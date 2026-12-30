import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItemCard } from './components/menu-item-card/menu-item-card';
import { MenuItem } from './models/menu-item.model';
import { CartService } from './services/cart.service';
import { MenuService } from './services/menu.service';

// Keep the homepage order and photos independent of the menu's sort order.
const favorites = [
  { itemId: 1, imageUrl: 'home/cheeseburger.jpg' },
  { itemId: 4, imageUrl: 'home/fries.jpg' },
  { itemId: 6, imageUrl: 'home/shake.jpg' },
];

@Component({
  selector: 'app-home',
  imports: [CurrencyPipe, MenuItemCard, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly cart = inject(CartService);
  protected readonly featured = signal<MenuItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly combo = computed(() =>
    this.featured().length === favorites.length ? this.featured() : null
  );
  protected readonly comboPrice = computed(() =>
    (this.combo() ?? []).reduce(
      (cents, item) => cents + Math.round(item.price * 100), 0
    ) / 100
  );

  constructor() {
    inject(MenuService).getMenu().subscribe({
      next: items => {
        this.featured.set(favorites.flatMap(({ itemId, imageUrl }) => {
          const item = items.find(item => item.itemId === itemId);
          return item ? [{ ...item, imageUrl }] : [];
        }));
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
