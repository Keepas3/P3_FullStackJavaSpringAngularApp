import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { OrderNotice } from '../../../components/order-notice/order-notice';
import { OrderResponse, OrderService } from '../../../services/order.service';

const FINISHED = ['Completed', 'Cancelled'];

@Component({
  selector: 'app-order-history',
  imports: [CurrencyPipe, DatePipe, RouterLink, OrderNotice],
  templateUrl: './order-history.html',
  styleUrl: './order-history.css',
})
export class OrderHistory {
  private readonly notice = viewChild.required(OrderNotice);
  private readonly service = inject(OrderService); 
  private readonly destroyRef = inject(DestroyRef); 

  protected readonly orders = signal<OrderResponse[] | null>(null);
  protected readonly problem = signal<'signed-out' | 'unavailable' | null>(null);

  // the order waiting for the customer to confirm a cancellation
  protected readonly confirming = signal<number | null>(null);
  protected readonly cancelling = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');

  protected readonly current = computed(() =>
    (this.orders() ?? []).filter(order => !FINISHED.includes(order.status)));
  protected readonly previous = computed(() =>
    (this.orders() ?? []).filter(order => FINISHED.includes(order.status)));

  constructor() {
    this.load(); 
  }

  private load(): void {
    this.service.getHistory().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: orders => this.orders.set(orders),
      error: (error: HttpErrorResponse) =>
        this.problem.set(error.status === 401 ? 'signed-out' : 'unavailable'),
    });
  }

  protected askToCancel(orderId: number | null): void {
    this.message.set('');
    this.error.set('');
    this.confirming.set(orderId);
  }

  protected cancel(orderId: number): void {
    if (this.cancelling()) return; 
    this.cancelling.set(true); 
    this.error.set('');
    this.service.cancelOrder(orderId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.orders.update(orders => orders?.map(order => 
          order.orderId === orderId ? { ...order, status: 'Cancelled' } : order) ?? null);
        this.notice().show(orderId, 'Order cancelled');
        this.finishCancel(); 
      }, 
      error: (response: HttpErrorResponse) => {
        if (response.status === 401) this.problem.set('signed-out'); 
        else if (response.status === 409) {
          // preparation started after this page loaded, so fetch the new status
          this.message.set(`Order #${orderId} can no longer be cancelled.`)
          this.load(); 
        }
        else {
          this.error.set('We could not cancel your order. Try again.'); 
          this.cancelling.set(false); 
          return; 
        }
        this.finishCancel(); 
      },
    });
  }

  private finishCancel(): void {
    this.cancelling.set(false); 
    this.confirming.set(null); 
  }
  // "Classic burger and 2 × House fries"
  protected summary(order: OrderResponse): string {
    const names = order.items.map(item =>
      item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name);
    const last = names.pop() ?? '';
    return names.length ? `${names.join(', ')} and ${last}` : last;
  }

  protected isToday(time: string): boolean {
    return new Date(time).toDateString() === new Date().toDateString();
  }
}