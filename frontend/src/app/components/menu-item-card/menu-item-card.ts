import { CurrencyPipe } from '@angular/common';
import { afterNextRender, Component, computed, ElementRef, inject, Injector, input, viewChild } from '@angular/core';
import { MenuItem } from '../../models/menu-item.model';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-menu-item-card',
  imports: [CurrencyPipe],
  templateUrl: './menu-item-card.html',
  styleUrl: './menu-item-card.css',
})
export class MenuItemCard {
  private readonly injector = inject(Injector);
  private readonly action = viewChild<ElementRef<HTMLButtonElement>>('action');
  readonly item = input.required<MenuItem>();
  readonly showQuantityControls = input(false);
  protected readonly cart = inject(CartService);
  protected readonly quantity = computed(() =>
    this.cart.items().find(line => line.item.itemId === this.item().itemId)?.quantity ?? 0
  );

  protected changeQuantity(event: MouseEvent, change: 1 | -1): void {
    const replaceButton = change === 1 ? this.quantity() === 0 : this.quantity() === 1;
    if (change === 1) this.cart.addItem(this.item());
    else this.cart.decreaseQuantity(this.item().itemId);

    // Keyboard activation replaces the focused button at the zero/one boundary.
    if (event.detail === 0 && this.showQuantityControls() && replaceButton) {
      afterNextRender(() => this.action()?.nativeElement.focus(), { injector: this.injector });
    }
  }
}
