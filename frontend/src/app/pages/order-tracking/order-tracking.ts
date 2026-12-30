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
    protected readonly problem = signal<'invalid-link' | 'unavailable' | null>(null); 

    constructor() {
        inject(ActivatedRoute).paramMap.pipe(
            map(params => params.get('token') ?? ''), 
            // now loads, and then checks for a new status every 30 secs
            switchMap(token => {
                this.order.set(null); 
                this.problem.set(null); 
                return timer(0, 30_000).pipe(
                    switchMap(() => this.orders.trackGuestOrder(token).pipe(
                        catchError((error: HttpErrorResponse) => {
                            // a temporay crash or failure keeps the last known on screen
                            if (error.status === 404) this.order.set(null); 
                            this.problem.set(error.status === 404 ? 'invalid-link' : 'unavailable');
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
    

    // 1 is received, 2 is preparing, 3 is ready. A completed order passes all three
    protected step(status: string): number {
        return status === 'Completed' ? STEPS.length : STEPS.indexOf(status) + 1;
    }
}