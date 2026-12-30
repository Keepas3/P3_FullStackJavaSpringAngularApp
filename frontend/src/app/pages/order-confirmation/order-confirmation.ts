import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { OrderResponse } from '../../services/order.service';

@Component({
  selector: 'app-order-confirmation',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.css',
})
export class OrderConfirmation {
  // Navigation info keeps the email and receipt out of the URL and history.
  private readonly info = inject(Router).currentNavigation()?.extras.info as
    { email: string; order: OrderResponse } | undefined;
  protected readonly email = this.info?.email;
  protected readonly order = this.info?.order;
}
