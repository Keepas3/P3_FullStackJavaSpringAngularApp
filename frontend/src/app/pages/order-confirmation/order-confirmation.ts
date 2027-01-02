import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AccountService } from '../../services/account.service';
import { OrderService } from '../../services/order.service';
import { readReceipt, Receipt } from '../../services/receipt';

@Component({
  selector: 'app-order-confirmation',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.css',
})
export class OrderConfirmation {
  protected readonly receipt = signal<Receipt | null>(null);
  protected readonly loading = signal(false);

  constructor() {
    const extras = inject(Router).currentNavigation()?.extras;
    // Only restore the receipt belonging to this browser history entry.
    const saved = (extras?.info as Receipt | undefined) ?? readReceipt(extras?.state?.['receiptId']);
    if (!saved) return;
    if ('order' in saved) {
      this.receipt.set(saved);
      return;
    }

    // The server checks that this order belongs to the current session.
    this.loading.set(true);
    forkJoin({
      account: inject(AccountService).getAccount(),
      order: inject(OrderService).getOrder(String(saved.orderId)),
    }).pipe(takeUntilDestroyed()).subscribe({
      next: ({ account, order }) => {
        this.receipt.set({ email: account.email, order });
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
