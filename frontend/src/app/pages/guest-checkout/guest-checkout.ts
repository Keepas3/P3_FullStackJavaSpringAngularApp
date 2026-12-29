import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-guest-checkout',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './guest-checkout.html',
  styleUrl: './guest-checkout.css',
})
export class GuestCheckout {
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });

  protected previewOrder(event: Event): void {
    event.preventDefault();
    this.email.markAsTouched();
    if (this.email.invalid || !this.cart.itemCount()) return;

    // Navigation info keeps the email out of the URL and browser history.
    this.router.navigate(['/order-confirmation'], { info: this.email.value });
  }
}
