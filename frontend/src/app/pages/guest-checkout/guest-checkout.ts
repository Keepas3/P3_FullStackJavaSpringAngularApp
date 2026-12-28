import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-guest-checkout',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './guest-checkout.html',
  styleUrl: './guest-checkout.css',
})
export class GuestCheckout {
  protected readonly cart = inject(CartService);
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly previewReady = signal(false);

  protected previewOrder(event: Event): void {
    event.preventDefault();
    this.email.markAsTouched();
    this.previewReady.set(this.email.valid && this.cart.itemCount() > 0);
  }
}
