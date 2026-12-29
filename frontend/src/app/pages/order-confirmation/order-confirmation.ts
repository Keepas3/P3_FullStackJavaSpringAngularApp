import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { OrderResponse } from '../../services/order.service';

@Component({
  selector: 'app-order-confirmation',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.css',
})
export class OrderConfirmation {
  // Navigation info keeps the guest email and receipt out of the URL and history.
  private readonly info = inject(Router).currentNavigation()?.extras.info as
    { email: string; order?: OrderResponse } | undefined;
  protected readonly email = this.info?.email;
  protected readonly order = this.info?.order;

  // Only the account preview uses local cart values.
  private readonly cart = inject(CartService);
  protected readonly items = this.order?.items ?? this.cart.items().map(({ item, quantity }) =>
    ({ name: item.name, unitPrice: item.price, quantity })
  );
  protected readonly total = this.order?.totalPrice ?? this.cart.total();
  protected readonly pickupTime = this.order?.estimatedPickupTime ?? new Date(Date.now() + 20 * 60 * 1000);
}
