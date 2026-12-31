import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, merge, switchMap, takeWhile, timer } from 'rxjs';
import { OrderActivity, OrderService } from '../../services/order.service';

@Component({
  selector: 'app-order-activity-feed',
  imports: [DatePipe],
  templateUrl: './order-activity-feed.html',
  styleUrl: './order-activity-feed.css',
})
export class OrderActivityFeed {
  private readonly orders = inject(OrderService);
  readonly orderId = input.required<number>();
  readonly token = input.required<string | null>();
  readonly cancelled = input.required<boolean>();

  private readonly afterCancellation = toObservable(this.cancelled).pipe(
    switchMap(cancelled => cancelled ? timer(1200) : EMPTY),
  );

  protected readonly labels = {
    ORDER_CREATED: 'Order placed',
    ORDER_UPDATED: 'Order updated',
    ORDER_CANCELLED: 'Order cancelled',
  };
  protected readonly entries = signal<OrderActivity[] | null>(null);
  protected readonly unavailable = signal(false);
  protected readonly notice = signal('');

  constructor() {
    effect(onCleanup => {
      const id = this.orderId();
      const token = this.token();
      this.entries.set(null);
      this.unavailable.set(false);
      this.notice.set('');
      const seen = new Set<string>();
      let loaded = false;
      let hide: ReturnType<typeof setTimeout>;

      // Check again shortly after cancellation in case Kafka is still saving the event.
      const refresh = merge(timer(0, 30_000), this.afterCancellation);
      const subscription = refresh.pipe(
        switchMap(() => this.orders.getActivity(id, token).pipe(
          catchError(error => {
            this.unavailable.set(true);
            if ([401, 403, 404].includes(error.status)) {
              this.entries.set(null);
              this.notice.set('');
            }
            return EMPTY;
          }),
        )),
        takeWhile(events => !events.some(e => e.type === 'ORDER_CANCELLED'), true),
      ).subscribe(events => {
        // The first response is history. Only announce new event IDs after that.
        const latest = loaded && events.find(event => !seen.has(event.eventId));
        if (latest) {
          this.notice.set(this.labels[latest.type]);
          clearTimeout(hide);
          hide = setTimeout(() => this.notice.set(''), 4000);
        }
        events.forEach(event => seen.add(event.eventId));
        loaded = true;
        this.entries.set(events);
        this.unavailable.set(false);
      });

      onCleanup(() => {
        subscription.unsubscribe();
        clearTimeout(hide);
      });
    });
  }
}
