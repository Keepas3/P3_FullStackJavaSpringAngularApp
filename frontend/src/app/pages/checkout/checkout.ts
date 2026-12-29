import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { User } from '../../models/user.model';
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
  protected readonly customer: User | undefined = inject(ActivatedRoute).snapshot.data['customer'];
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });

  protected placeOrder(event: Event): void {
    event.preventDefault();
    if (!this.cart.itemCount() || this.submitting()) return;
    if (this.customer) {
      // Account checkout remains a preview until authentication is connected.
      this.router.navigate(['/order-confirmation'], { info: { email: this.customer.email } });
      return;
    }

    this.error.set('');
    this.email.markAsTouched();
    if (this.email.invalid) return;
    const email = this.email.value;
    const submittedItems = this.cart.items();
    this.submitting.set(true);
    this.orders.placeGuestOrder(email, submittedItems).subscribe({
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
    this.error.set(status === 400 || status === 404
      ? 'Check your email and cart. Each item must have a quantity between 1 and 99.'
      : 'We couldn’t confirm your order. Your items are still in the cart. Check with the restaurant before trying again.');
  }
}
