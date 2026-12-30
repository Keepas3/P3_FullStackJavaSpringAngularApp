import { CurrencyPipe, DatePipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { OrderResponse, OrderService } from "../../services/order.service";
import { catchError, EMPTY, map, switchMap, timer } from "rxjs";
import { HttpErrorResponse } from "@angular/common/http";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";


const STEPS = ['Pending', 'Preparing', 'Ready for pickup'];


@Component({
    selector: 'app-order-tracking', 
    imports: [CurrencyPipe, DatePipe, RouterLink ], 
    templateUrl: './order-tracking.html',
    styleUrl: './order-tracking.css',
})
export class OrderTracking {
    private readonly orders = inject(OrderService); 

    protected readonly order = signal<OrderResponse | null>(null); 
    protected readonly problem = signal<'invalid-link' | 'signed-out' | 'not-found' | 'unavailable' | null>(null);

    // Used by /track/:token (guest) and /orders/:orderId (signed in).
    constructor() {
        inject(ActivatedRoute).paramMap.pipe(
            // loads now, and then checks for a new status every 30 secs
            switchMap(params => {
                this.order.set(null);
                this.problem.set(null);
                const token = params.get('token');
                const request = token !== null
                    ? this.orders.trackGuestOrder(token)
                    : this.orders.getOrder(params.get('orderId') ?? '');
                return timer(0, 30_000).pipe(
                    switchMap(() => request.pipe(
                        catchError((error: HttpErrorResponse) => {
                            this.showError(error.status, token !== null);
                            return EMPTY;
                        }),
                    )),
                );
            }),
            takeUntilDestroyed(),
        ).subscribe(order => {
            this.order.set(order);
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