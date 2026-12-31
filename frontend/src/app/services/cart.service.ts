import { computed, Injectable, signal } from '@angular/core';
import { MenuItem } from '../models/menu-item.model';

export const CART_STORAGE_KEY = 'restaurant.cart.v1';

export interface CartItem {
  readonly item: MenuItem;
  readonly quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageWarning = signal<string | null>(null);
  readonly storageError = this.storageWarning.asReadonly();
  private readonly cartItems = signal<readonly CartItem[]>(this.loadItems());
  readonly items = this.cartItems.asReadonly();

  readonly itemCount = computed(() =>
    this.items().reduce((count, line) => count + line.quantity, 0)
  );
  // Keep in step with PickupEstimate.java, which sets the time saved on the order.
  readonly pickupMinutes = computed(() =>
    Math.min(60, 20 + Math.max(0, this.itemCount() - 3) * 2)
  );
  readonly total = computed(() =>
    this.items().reduce(
      (cents, line) => cents + Math.round(line.item.price * 100) * line.quantity, 0
    ) / 100
  );

  private readonly confirmation = signal<CartItem | 'combo' | null>(null);
  readonly lastAdded = this.confirmation.asReadonly();
  private readonly removal = signal<{ message: string; previous: readonly CartItem[] } | null>(null);
  readonly undoMessage = computed(() => this.removal()?.message);
  private confirmationTimer?: ReturnType<typeof setTimeout>;

  private loadItems(): CartItem[] {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
      if (!Array.isArray(saved)) throw new Error('Invalid saved cart');

      const validItems = saved.filter(line =>
        Number.isSafeInteger(line?.quantity) && line.quantity > 0 &&
        Number.isSafeInteger(line.item?.itemId) &&
        typeof line.item.name === 'string' &&
        Number.isFinite(line.item.price) && line.item.price >= 0 &&
        typeof line.item.category === 'string' &&
        (line.item.description === null || typeof line.item.description === 'string') &&
        (line.item.imageUrl === null || typeof line.item.imageUrl === 'string')
      );
      if (validItems.length !== saved.length) {
        this.storageWarning.set('Some saved items could not be restored. Please check your cart.');
      }
      return validItems;
    } catch {
      this.storageWarning.set('We couldn’t load your saved cart. You can still add items.');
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
      this.dismissStorageError();
    } catch {
      this.storageWarning.set(items.length
        ? 'We couldn’t save your cart. You may lose changes if you refresh.'
        : 'We couldn’t update your saved cart. Removed items may return if you refresh.');
    }
  }

  dismissStorageError(): void {
    this.storageWarning.set(null);
  }

  addItem(item: MenuItem): void {
    const items = [...this.items()];
    const added = this.addServing(items, item);
    this.setItems(items);
    this.showConfirmation(added);
  }

  addCombo(combo: readonly MenuItem[]): void {
    const items = [...this.items()];
    for (const item of combo) this.addServing(items, item);
    this.setItems(items);
    this.showConfirmation('combo');
  }

  private addServing(items: CartItem[], item: MenuItem): CartItem {
    const index = items.findIndex(line => line.item.itemId === item.itemId);
    const added = { item, quantity: (items[index]?.quantity ?? 0) + 1 };
    if (index === -1) items.push(added);
    else items[index] = added;
    return added;
  }

  private showConfirmation(added: CartItem | 'combo'): void {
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