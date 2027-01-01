import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, merge, switchMap, takeWhile, timer } from 'rxjs';
import { OrderNotice } from '../../components/order-notice/order-notice';
import { OrderActivity, OrderService } from '../../services/order.service';

@Component({
  selector: 'app-order-activity-feed',
  imports: [DatePipe, OrderNotice],
  templateUrl: './order-activity-feed.html',
  styleUrl: './order-activity-feed.css',
})
export class OrderActivityFeed {
  private readonly orders = inject(OrderService);
  readonly orderId = input.required<number>();
  readonly token = input.required<string | null>();
  readonly cancelled = input.required<boolean>();

  private readonly cancelledChanges = toObservable(this.cancelled);

  protected readonly labels = {
    ORDER_CREATED: 'Order placed',
    ORDER_UPDATED: 'Order updated',
    ORDER_CANCELLED: 'Order cancelled',
  };
  protected readonly entries = signal<OrderActivity[] | null>(null);
  protected readonly unavailable = signal(false);
  private readonly notice = viewChild.required(OrderNotice);

  constructor() {
    effect(onCleanup => {
      const id = this.orderId();
      const token = this.token();
      this.entries.set(null);
      this.unavailable.set(false);
      this.notice().clear();
      const seen = new Set<string>();
      let loaded = false;
      // A status change and its Kafka event can arrive in either order.
      let cancelled = untracked(this.cancelled);
      const announceCancellation = () => {
        if (!cancelled) this.notice().show(id, this.labels.ORDER_CANCELLED);
        cancelled = true;
      };
      const afterCancellation = this.cancelledChanges.pipe(
        switchMap(value => {
          if (!value) return EMPTY;
          announceCancellation();
          // Give Kafka time to save the event before fetching activity again.
          return timer(1200);
        }),
      );
      const refresh = merge(timer(0, 30_000), afterCancellation);
      const subscription = refresh.pipe(
        switchMap(() => this.orders.getActivity(id, token).pipe(
          catchError(error => {
            this.unavailable.set(true);
            if ([401, 403, 404].includes(error.status)) {
              this.entries.set(null);
              this.notice().clear();
            }
            return EMPTY;
          }),
        )),
        takeWhile(events => !events.some(e => e.type === 'ORDER_CANCELLED'), true),
      ).subscribe(events => {
        // The first response is history. Only announce new event IDs after that.
        const latest = loaded && events.find(event => !seen.has(event.eventId));
        if (latest && !cancelled) {
          if (latest.type === 'ORDER_CANCELLED') announceCancellation();
          else this.notice().show(id, this.labels[latest.type]);
        }
        events.forEach(event => seen.add(event.eventId));
        loaded = true;
        this.entries.set(events);
        this.unavailable.set(false);
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }
}
