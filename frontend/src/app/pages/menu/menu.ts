import { Component, computed, inject, signal } from '@angular/core';
import { MenuItemCard } from '../../components/menu-item-card/menu-item-card';
import { MenuItem } from '../../models/menu-item.model';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-menu',
  imports: [MenuItemCard],
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class Menu {
  private readonly menuService = inject(MenuService);

  protected readonly items = signal<MenuItem[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly categories = computed(() => {
    const order = ['Burgers', 'Mains', 'Sandwiches', 'Salads', 'Sides', 'Drinks', 'Desserts'];
    const names = new Set(this.items().map(item => item.category));
    const extra = [...names].filter(name => !order.includes(name)).sort();
    return [...order.filter(name => names.has(name)), ...extra];
  });
  protected readonly sections = computed(() =>
    this.categories()
      .filter(category => !this.selected() || category === this.selected())
      .map(category => ({
        category,
        items: this.items().filter(item => item.category === category),
      }))
  );
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  constructor() {
    this.menuService.getMenu().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
