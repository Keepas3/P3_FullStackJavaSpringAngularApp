import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { OrderResponse, OrderService } from '../../../services/order.service';

const FINISHED = ['Completed', 'Cancelled'];

@Component({
  selector: 'app-order-history',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-history.html',
  styleUrl: './order-history.css',
})
export class OrderHistory {
  protected readonly orders = signal<OrderResponse[] | null>(null);
  protected readonly problem = signal<'signed-out' | 'unavailable' | null>(null);

  protected readonly current = computed(() =>
    (this.orders() ?? []).filter(order => !FINISHED.includes(order.status)));
  protected readonly previous = computed(() =>
    (this.orders() ?? []).filter(order => FINISHED.includes(order.status)));

  constructor() {
    inject(OrderService).getHistory().pipe(takeUntilDestroyed()).subscribe({
      next: orders => this.orders.set(orders),
      error: (error: HttpErrorResponse) =>
        this.problem.set(error.status === 401 ? 'signed-out' : 'unavailable'),
    });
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