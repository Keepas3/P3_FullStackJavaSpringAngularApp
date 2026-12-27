import { computed, Injectable, signal } from '@angular/core';
import { MenuItem } from '../models/menu-item.model';

export interface CartItem {
  readonly item: MenuItem;
  readonly quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly cartItems = signal<readonly CartItem[]>([]);
  readonly items = this.cartItems.asReadonly();

  readonly itemCount = computed(() =>
    this.items().reduce((count, line) => count + line.quantity, 0)
  );

  addItem(item: MenuItem): void {
    this.cartItems.update(items => {
      const existing = items.find(line => line.item.itemId === item.itemId);

      if (!existing) {
        return [...items, { item, quantity: 1 }];
      }

      return items.map(line =>
        line === existing ? { ...line, quantity: line.quantity + 1 } : line
      );
    });
  }

  clear(): void {
    this.cartItems.set([]);
  }
}
