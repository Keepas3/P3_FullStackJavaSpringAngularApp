import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { CART_STORAGE_KEY, CartService } from '../../services/cart.service';
import { Checkout } from './checkout';

describe('Checkout', () => {
  beforeEach(() => {
    localStorage.removeItem(CART_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('hides the checkout form when the cart is empty', () => {
    const fixture = TestBed.createComponent(Checkout);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Your cart is empty');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('hides guest checkout after returning to the cart and removing the last item', async () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    const fixture = await RouterTestingHarness.create('/guest-checkout');
    fixture.routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/cart"]')!.click();
    await fixture.fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.routeNativeElement!;
    const remove = Array.from(page.querySelectorAll('button')).find(
      button => button.textContent.trim() === 'Remove'
    );
    remove!.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('Your cart is empty');
    expect(page.querySelector('a[href="/guest-checkout"]')).toBeNull();
    expect(cart.total()).toBe(0);
  });

  it('keeps items for invalid emails and clears them after guest confirmation', async () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    cart.increaseQuantity(4);
    const fixture = await RouterTestingHarness.create('/guest-checkout');
    const page = fixture.routeNativeElement!;
    expect(page.querySelector('.total')?.textContent).toContain('$7.00');

    const input = page.querySelector('input')!;
    const preview = async (email: string) => {
      input.value = email;
      input.dispatchEvent(new Event('input'));
      page.querySelector('button')!.click();
      await fixture.fixture.whenStable();
      fixture.detectChanges();
    };

    await preview('');
    expect(TestBed.inject(Router).url).toBe('/guest-checkout');
    expect(page.textContent).toContain('Enter your email address');
    await preview('invalid');
    expect(TestBed.inject(Router).url).toBe('/guest-checkout');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(cart.itemCount()).toBe(2);
    expect(page.textContent).toContain('Enter a valid email');
    await preview('guest@example.com');
    expect(TestBed.inject(Router).url).toBe('/order-confirmation');
    const confirmation = fixture.routeNativeElement!;
    expect(confirmation.textContent).toContain('guest@example.com');
    expect(confirmation.textContent).toContain('Sample order #1042');
    expect(confirmation.querySelector('.total')?.textContent).toContain('$7.00');
    expect(cart.itemCount()).toBe(0);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it('previews account checkout from the cart without asking for an email', async () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    cart.increaseQuantity(4);
    const fixture = await RouterTestingHarness.create('/cart');
    fixture.routeNativeElement!.querySelector<HTMLAnchorElement>('a[href="/checkout"]')!.click();
    await fixture.fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.routeNativeElement!;
    expect(page.textContent).toContain('Alex Morgan');
    expect(page.textContent).toContain('alex@example.com');
    expect(page.querySelector('input')).toBeNull();
    expect(page.querySelector('.total')?.textContent).toContain('$7.00');

    page.querySelector('button')!.click();
    await fixture.fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/order-confirmation');
    expect(fixture.routeNativeElement?.textContent).toContain('alex@example.com');
    expect(fixture.routeNativeElement?.textContent).toContain('$7.00');
    expect(cart.itemCount()).toBe(0);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it('leaves the cart intact when confirmation is opened directly', async () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    const fixture = await RouterTestingHarness.create('/order-confirmation');
    expect(cart.itemCount()).toBe(1);
    expect(fixture.routeNativeElement?.textContent).toContain('No order to preview');
    expect(fixture.routeNativeElement?.querySelector('aside')).toBeNull();
  });
});
