import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { GuestCheckout } from './guest-checkout';

describe('GuestCheckout', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('hides the checkout form when the cart is empty', () => {
    const fixture = TestBed.createComponent(GuestCheckout);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Your cart is empty');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('shows the shared total and validates a preview without clearing the cart', () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    cart.increaseQuantity(4);
    const fixture = TestBed.createComponent(GuestCheckout);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.total')?.textContent).toContain('$7.00');

    const input = page.querySelector('input')!;
    const preview = (email: string) => {
      input.value = email;
      input.dispatchEvent(new Event('input'));
      page.querySelector('button')!.click();
      fixture.detectChanges();
    };

    preview('');
    expect(page.textContent).toContain('Enter your email address');
    preview('invalid');
    expect(page.textContent).toContain('Enter a valid email');
    preview('guest@example.com');
    expect(page.querySelector('[role="status"]')?.textContent).toContain('ready for checkout');
    expect(cart.itemCount()).toBe(2);
  });
});
