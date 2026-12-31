import { OrderActivityFeed } from './order-activity-feed';
import { CurrencyPipe, DatePipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { OrderResponse, OrderService } from "../../services/order.service";
import { catchError, EMPTY, filter, finalize, map, merge, Subject, switchMap, timer } from "rxjs";
import { HttpErrorResponse } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";


const STEPS = ['Pending', 'Preparing', 'Ready for pickup'];


@Component({
    selector: 'app-order-tracking', 
    imports: [CurrencyPipe, DatePipe, RouterLink, OrderActivityFeed],
    templateUrl: './order-tracking.html',
    styleUrl: './order-tracking.css',
})
export class OrderTracking {
    private readonly orders = inject(OrderService); 

    protected readonly guestToken = signal<string | null>(null);
    protected readonly order = signal<OrderResponse | null>(null); 
    protected readonly problem = signal<'invalid-link' | 'signed-out' | 'not-found' | 'unavailable' | null>(null);

    private readonly cancelRequests = new Subject<void>();
    protected readonly confirming = signal(false);
    protected readonly cancelling = signal(false);
    protected readonly cancelError = signal('');

    protected cancel(): void {
        if (this.confirming() && !this.cancelling() && this.order()?.status === 'Pending') {
            this.cancelRequests.next();
        }
    }

    // Used by /track/:token (guest) and /orders/:orderId (signed in).
    constructor() {
        inject(ActivatedRoute).paramMap.pipe(
            // loads now, and then checks for a new status every 30 secs
            switchMap(params => {
                this.order.set(null);
                this.problem.set(null);
                const token = params.get('token');
                this.guestToken.set(token);
                this.confirming.set(false);
                this.cancelError.set('');
                const request = token !== null
                    ? this.orders.trackGuestOrder(token)
                    : this.orders.getOrder(params.get('orderId') ?? '');
                const refresh = request.pipe(catchError((error: HttpErrorResponse) => {
                    this.showError(error.status, token !== null);
                    return EMPTY;
                }));
                // A confirmation replaces any stale refresh. Polling never interrupts a cancellation.
                const polls = timer(0, 30_000).pipe(
                    filter(() => !this.cancelling() && this.order()?.status !== 'Cancelled'),
                    map(() => 'refresh'),
                );
                return merge(polls, this.cancelRequests).pipe(
                    switchMap(action => {
                        const order = this.order();
                        if (action === 'refresh' || !order) return refresh;
                        this.cancelling.set(true);
                        this.cancelError.set('');
                        const cancel = token !== null
                            ? this.orders.cancelGuestOrder(token)
                            : this.orders.cancelOrder(order.orderId);
                        return cancel.pipe(
                            map(() => ({ ...order, status: 'Cancelled' })),
                            catchError((error: HttpErrorResponse) => {
                                if (error.status === 409) {
                                    this.confirming.set(false);
                                    this.cancelError.set('This order is no longer pending and cannot be cancelled.');
                                    return refresh;
                                }
                                if ([400, 401, 404].includes(error.status)) this.showError(error.status, token !== null);
                                else this.cancelError.set('We could not confirm cancellation. Please try again.');
                                return EMPTY;
                            }),
                            finalize(() => this.cancelling.set(false)),
                        );
                    }),
                );
            }),
            takeUntilDestroyed(),
        ).subscribe(order => {
            this.order.set(order);
            if (order.status === 'Cancelled') this.cancelError.set('');
            if (order.status !== 'Pending') this.confirming.set(false);
            this.problem.set(null);
        });
    }

    private showError(status: number, isGuest: boolean): void {
        if (status === 401) this.problem.set('signed-out');
        else if (status === 404 || status === 400) this.problem.set(isGuest ? 'invalid-link' : 'not-found');
        else {
            // a temporary failure keeps the last known order on screen
            this.problem.set('unavailable');
            return;
        }
        this.order.set(null);
    }
    

    // 1 is received, 2 is preparing, 3 is ready. A completed order passes all three
    protected step(status: string): number {
        return status === 'Completed' ? STEPS.length : STEPS.indexOf(status) + 1;
    }
}