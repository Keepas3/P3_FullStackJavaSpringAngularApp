import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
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
  readonly showQuantityControls = input(false);
  protected readonly cart = inject(CartService);
  protected readonly quantity = computed(() =>
    this.cart.items().find(line => line.item.itemId === this.item().itemId)?.quantity ?? 0
  );
}
