import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Account, AccountService } from '../../services/account.service';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-checkout',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private readonly router = inject(Router);
  private readonly orders = inject(OrderService);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  protected readonly cart = inject(CartService);
  private readonly accounts = inject(AccountService);
  protected readonly account = !!inject(ActivatedRoute).snapshot.data['account'];
  protected readonly customer = signal<Account | null>(null);
  protected readonly checking = signal(false);

  constructor() {
    if (this.account && this.cart.itemCount()) {
      this.checking.set(true);
      this.accounts.getAccount().subscribe({
        next: user => {
          this.customer.set(user);
          this.checking.set(false);
        },
        error: response => {
          this.checking.set(false);
          if (response.status !== 401) this.error.set('Could not load your account. Please try again.');
        },
      });
    }
  }

  protected signIn(event: Event, email: string, password: string): void {
    event.preventDefault();
    if (this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');
    this.accounts.signIn(email, password).subscribe({
      next: user => {
        this.customer.set(user);
        this.submitting.set(false);
      },
      error: () => {
        this.error.set('Could not sign in. Check your email and password and try again.');
        this.submitting.set(false);
      },
    });
  }

  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });

  protected placeOrder(event: Event): void {
    event.preventDefault();
    if (!this.cart.itemCount() || this.submitting()) return;
    const customer = this.customer();
    this.error.set('');
    if (this.account && !customer) return;
    if (!this.account) {
      this.email.markAsTouched();
      if (this.email.invalid) return;
    }
    const email = customer?.email ?? this.email.value;
    const submittedItems = this.cart.items();
    this.submitting.set(true);
    const request = this.account
      ? this.orders.placeOrder(submittedItems)
      : this.orders.placeGuestOrder(email, submittedItems);
    request.subscribe({
      next: order => {
        if (!order?.orderId || !order.status || !Number.isFinite(order.totalPrice) ||
            !Number.isFinite(Date.parse(order.estimatedPickupTime)) ||
            !Array.isArray(order.items) || !order.items.length ||
            !order.items.every(line => line?.name && line.quantity > 0 && Number.isFinite(line.unitPrice))) {
          this.showError();
          return;
        }
        // Never erase cart edits made while the request was in flight.
        if (this.cart.items() === submittedItems) this.cart.clear();
        this.router.navigate(['/order-confirmation'], { info: { email, order } });
      },
      error: response => this.showError(response.status),
    });
  }

  private showError(status?: number): void {
    this.submitting.set(false);
    if (this.account && status === 401) {
      this.customer.set(null);
      this.error.set('Please sign in again. Your cart is saved.');
      return;
    }
    this.error.set(status === 400 || status === 404
      ? 'Check your email and cart. Each item must have a quantity between 1 and 99.'
      : 'We couldn’t confirm your order. Your items are still in the cart. Check with the restaurant before trying again.');
  }
}
