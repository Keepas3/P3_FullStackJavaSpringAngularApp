import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CART_STORAGE_KEY } from '../../services/cart.service';
import { Cart } from './cart';

describe('Cart', () => {
  it('offers the menu and hides both checkout options when the cart starts empty', () => {
    localStorage.removeItem(CART_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Cart);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.textContent).toContain('Your cart is empty');
    expect(page.querySelector('a[href="/menu"]')?.textContent).toContain('Browse the menu');
    expect(page.querySelector('a[href="/checkout"], a[href="/guest-checkout"]')).toBeNull();
  });
});
