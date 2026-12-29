import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-order-confirmation',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.css',
})
export class OrderConfirmation {
  // Keep the receipt visible after checkout clears the live cart.
  private readonly cart = inject(CartService);
  protected readonly items = this.cart.items();
  protected readonly total = this.cart.total();
  protected readonly email = inject(Router).currentNavigation()?.extras.info;
  protected readonly pickupTime = new Date(Date.now() + 20 * 60 * 1000);
}
