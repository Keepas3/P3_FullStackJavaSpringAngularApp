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
  readonly total = computed(() =>
  this.items().reduce( (cents, line) => cents + Math.round(line.item.price * 100) * line.quantity, 0
  ) / 100
);

  addItem(item: MenuItem): void {
    if (this.items().some(line => line.item.itemId === item.itemId)) {
      this.increaseQuantity(item.itemId);
      return;
    }

    this.cartItems.update(items => [...items, { item, quantity: 1 }]);
  }

  increaseQuantity(itemId: number): void {
    this.changeQuantity(itemId, 1);
  }

  decreaseQuantity(itemId: number): void {
    this.changeQuantity(itemId, -1);
  }

  private changeQuantity(itemId: number, change: 1 | -1): void {
    const line = this.items().find(entry => entry.item.itemId === itemId);
    if (!line) return;

    const quantity = line.quantity + change;
    if (quantity <= 0) {
      this.removeItem(itemId);
      return;
    }

    this.cartItems.update(items =>
      items.map(entry => entry === line ? { ...entry, quantity } : entry)
    );
  }

  removeItem(itemId: number): void {
    this.cartItems.update(items => items.filter(line => line.item.itemId !== itemId));
  }

  clear(): void {
    this.cartItems.set([]);
  }
}
