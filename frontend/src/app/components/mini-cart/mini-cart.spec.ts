import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CART_STORAGE_KEY, CartService } from '../../services/cart.service';
import { MiniCart } from './mini-cart';

describe('MiniCart', () => {
  beforeEach(() => {
    localStorage.removeItem(CART_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function setup() {
    const fixture = TestBed.createComponent(MiniCart);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const trigger = page.querySelector<HTMLButtonElement>('.cart-link')!;
    return { fixture, page, trigger };
  }

  it('opens an empty preview and closes it from the Cart button or outside', () => {
    const { fixture, page, trigger } = setup();
    expect(page.querySelector('section')).toBeNull();
    trigger.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('Your cart is empty');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    trigger.click();
    fixture.detectChanges();
    expect(page.querySelector('section')).toBeNull();
    trigger.click();
    fixture.detectChanges();
    document.body.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows saved items and follows changes to the shared cart', () => {
    const item = { itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null };
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([{ item, quantity: 2 }]));
    const { fixture, page, trigger } = setup();
    const cart = TestBed.inject(CartService);
    trigger.click();
    fixture.detectChanges();
    expect(page.querySelector('li')?.textContent).toContain('Fries');
    expect(page.querySelector('small')?.textContent).toContain('2 × $3.50');
    expect(page.querySelector('.subtotal')?.textContent).toContain('$7.00');
    cart.increaseQuantity(4);
    fixture.detectChanges();
    expect(trigger.textContent).toContain('(3)');
    expect(page.querySelector('.subtotal')?.textContent).toContain('$10.50');
    cart.clearWithUndo();
    fixture.detectChanges();
    expect(page.textContent).toContain('Your cart is empty');
    cart.undoRemoval();
    fixture.detectChanges();
    expect(page.querySelector('.subtotal')?.textContent).toContain('$10.50');
  });

  it('dismisses an add notification when opened but preserves Undo', () => {
    const { fixture, trigger } = setup();
    const cart = TestBed.inject(CartService);
    cart.addItem({ itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null });
    trigger.click();
    fixture.detectChanges();
    expect(cart.lastAdded()).toBeNull();
    trigger.click();
    cart.clearWithUndo();
    trigger.click();
    expect(cart.undoMessage()).toBe('Cart cleared');
  });

  it('returns focus to the trigger after closing with Escape or the close button', () => {
    const { fixture, page, trigger } = setup();
    for (const action of ['escape', 'close']) {
      trigger.click();
      fixture.detectChanges();
      const close = page.querySelector<HTMLButtonElement>('.close')!;
      close.focus();
      if (action === 'escape') {
        close.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else {
        close.click();
      }
      fixture.detectChanges();
      expect(page.querySelector('section')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    }
  });
});
