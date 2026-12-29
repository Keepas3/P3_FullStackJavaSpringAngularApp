import { computed, Injectable, signal } from '@angular/core';
import { MenuItem } from '../models/menu-item.model';

export const CART_STORAGE_KEY = 'restaurant.cart.v1';

export interface CartItem {
  readonly item: MenuItem;
  readonly quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly cartItems = signal<readonly CartItem[]>(this.loadItems());
  readonly items = this.cartItems.asReadonly();

  readonly itemCount = computed(() =>
    this.items().reduce((count, line) => count + line.quantity, 0)
  );
  readonly total = computed(() =>
    this.items().reduce(
      (cents, line) => cents + Math.round(line.item.price * 100) * line.quantity, 0
    ) / 100
  );

  private readonly confirmation = signal<CartItem | null>(null);
  readonly lastAdded = this.confirmation.asReadonly();
  private readonly removal = signal<{ message: string; previous: readonly CartItem[] } | null>(null);
  readonly undoMessage = computed(() => this.removal()?.message);
  private confirmationTimer?: ReturnType<typeof setTimeout>;

  private loadItems(): CartItem[] {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
      if (!Array.isArray(saved)) return [];

      return saved.filter(line =>
        Number.isSafeInteger(line?.quantity) && line.quantity > 0 &&
        Number.isSafeInteger(line.item?.itemId) &&
        typeof line.item.name === 'string' &&
        Number.isFinite(line.item.price) && line.item.price >= 0 &&
        typeof line.item.category === 'string' &&
        (line.item.description === null || typeof line.item.description === 'string') &&
        (line.item.imageUrl === null || typeof line.item.imageUrl === 'string')
      );
    } catch {
      // Storage may be blocked or contain invalid JSON.
      return [];
    }
  }

  private setItems(items: readonly CartItem[], undoMessage?: string): void {
    // A later edit must never be overwritten by an older Undo.
    this.dismissConfirmation();
    if (undoMessage) {
      this.removal.set({ message: undoMessage, previous: this.items() });
      this.confirmationTimer = setTimeout(() => this.dismissConfirmation(), 8000);
    }
    this.cartItems.set(items);
    try {
      if (items.length) {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } else {
        localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch {
      // The cart still works in memory when storage is unavailable.
    }
  }

  addItem(item: MenuItem): void {
    const existing = this.items().find(line => line.item.itemId === item.itemId);
    const added = { item, quantity: (existing?.quantity ?? 0) + 1 };

    this.setItems(existing
      ? this.items().map(line => line === existing ? added : line)
      : [...this.items(), added]
    );

    this.confirmation.set(added);
    this.confirmationTimer = setTimeout(() => this.confirmation.set(null), 2800);
  }

  dismissConfirmation(): void {
    clearTimeout(this.confirmationTimer);
    this.confirmation.set(null);
    this.removal.set(null);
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

    this.setItems(this.items().map(entry => entry === line ? { ...entry, quantity } : entry));
  }

  removeItem(itemId: number): void {
    const removed = this.items().find(line => line.item.itemId === itemId);
    if (!removed) return;
    this.setItems(this.items().filter(line => line !== removed), removed.item.name + ' removed');
  }

  undoRemoval(): void {
    const removal = this.removal();
    if (removal) this.setItems(removal.previous);
  }

  clearWithUndo(): void {
    if (this.items().length) this.setItems([], 'Cart cleared');
  }

  clear(): void {
    this.setItems([]);
  }
}
