import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MenuItem } from '../../models/menu-item.model';
import { MenuService } from '../../services/menu.service';
import { OrderResponse, OrderService } from '../../services/order.service';

interface Line {
  itemId: number;
  name: string;
  price: number;
  quantity: number;
}

type State = 'loading' | 'ready' | 'locked' | 'signed-out' | 'not-found' | 'unavailable';

@Component({
  selector: 'app-edit-order',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './edit-order.html',
  styleUrl: './edit-order.css',
})
export class EditOrder {
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);

  protected readonly state = signal<State>('loading');
  protected readonly order = signal<OrderResponse | null>(null);
  protected readonly menu = signal<MenuItem[]>([]);
  protected readonly lines = signal<Line[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  // Menu items that are not on the order yet
  protected readonly others = computed(() =>
    this.menu().filter(item => !this.lines().some(line => line.itemId === item.itemId)));
  // Saving uses current menu prices, so the preview does too
  protected readonly total = computed(() =>
    this.lines().reduce((sum, line) => sum + line.price * line.quantity, 0));
  protected readonly changed = computed(() => {
    const saved = this.order()?.items ?? [];
    return saved.length !== this.lines().length || this.lines().some(line =>
      saved.find(item => item.itemId === line.itemId)?.quantity !== line.quantity);
  });

  constructor() {
    const orderId = inject(ActivatedRoute).snapshot.paramMap.get('orderId') ?? '';
    forkJoin({
      order: this.orders.getOrder(orderId),
      menu: inject(MenuService).getMenu(),
    }).pipe(takeUntilDestroyed()).subscribe({
      next: ({ order, menu }) => {
        this.order.set(order);
        this.menu.set(menu);
        this.lines.set(order.items.map(item => ({
          itemId: item.itemId,
          name: item.name,
          price: menu.find(entry => entry.itemId === item.itemId)?.price ?? item.unitPrice,
          quantity: item.quantity,
        })));
        this.state.set(order.status === 'Pending' ? 'ready' : 'locked');
      },
      error: (response: HttpErrorResponse) => {
        if (response.status === 401) this.state.set('signed-out');
        else if (response.status === 404 || response.status === 400) this.state.set('not-found');
        else this.state.set('unavailable');
      },
    });
  }

  protected changeQuantity(itemId: number, step: number): void {
    this.error.set('');
    this.lines.update(lines => lines.map(line => line.itemId === itemId
      ? { ...line, quantity: Math.min(99, Math.max(1, line.quantity + step)) }
      : line));
  }

  protected remove(itemId: number): void {
    this.error.set('');
    this.lines.update(lines => lines.filter(line => line.itemId !== itemId));
  }

  protected add(value: string): void {
    const item = this.others().find(entry => entry.itemId === Number(value));
    if (!item) return;
    this.error.set('');
    this.lines.update(lines =>
      [...lines, { itemId: item.itemId, name: item.name, price: item.price, quantity: 1 }]);
  }

  protected save(): void {
    const order = this.order();
    if (!order || !this.lines().length || !this.changed() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const items = this.lines().map(({ itemId, quantity }) => ({ itemId, quantity }));
    this.orders.updateOrder(order.orderId, items).subscribe({
      next: () => this.router.navigate(['/account'], { info: { updatedOrderId: order.orderId } }),
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        if (response.status === 401) this.state.set('signed-out');
        else if (response.status === 409) this.state.set('locked');
        else this.error.set('We could not save your changes. Try again.');
      },
    });
  }
}