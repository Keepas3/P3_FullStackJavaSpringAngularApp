import { CurrencyPipe } from '@angular/common';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-mini-cart',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './mini-cart.html',
  styleUrl: './mini-cart.css',
  host: {
    '(document:click)': 'closeIfOutside($event)',
    '(document:focusin)': 'closeIfOutside($event)',
  },
})
export class MiniCart {
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly cart = inject(CartService);
  protected readonly open = signal(false);

  protected toggle(): void {
    // Hide the added-item popup without cancelling an available Undo.
    if (!this.open() && this.cart.lastAdded()) this.cart.dismissConfirmation();
    this.open.update(open => !open);
  }

  protected closeIfOutside(event: Event): void {
    if (this.open() && !event.composedPath().includes(this.host.nativeElement)) {
      this.open.set(false);
    }
  }
}
