import { CurrencyPipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-menu-item-card',
  imports: [CurrencyPipe],
  templateUrl: './menu-item-card.html',
  styleUrl: './menu-item-card.css',
})
export class MenuItemCard {
  readonly item = input.required<MenuItem>();
  protected readonly cart = inject(CartService);
}
