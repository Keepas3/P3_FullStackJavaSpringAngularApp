import { HttpXsrfTokenExtractor, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { CART_STORAGE_KEY, CartService } from '../../services/cart.service';
import { RECEIPT_KEY } from '../../services/receipt';
import { Checkout } from './checkout';

describe('Checkout', () => {
  beforeEach(() => {
    sessionStorage.removeItem(RECEIPT_KEY);
    localStorage.removeItem(CART_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [
      provideRouter(routes), provideHttpClient(), provideHttpClientTesting(),
      { provide: HttpXsrfTokenExtractor, useValue: { getToken: () => 'test-token' } },
    ] });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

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
    const submit = (email: string) => {
      input.value = email;
      input.dispatchEvent(new Event('input'));
      page.querySelector('button')!.click();
      fixture.detectChanges();
    };

    submit('');
    expect(TestBed.inject(Router).url).toBe('/guest-checkout');
    expect(page.textContent).toContain('Enter your email address');
    submit('invalid');
    expect(TestBed.inject(Router).url).toBe('/guest-checkout');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(cart.itemCount()).toBe(2);
    expect(page.textContent).toContain('Enter a valid email');
    submit('guest@example.com');
    expect(page.querySelector('button')!.disabled).toBe(true);
    expect(cart.itemCount()).toBe(2);
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    const request = TestBed.inject(HttpTestingController).expectOne('/api/orders/guest');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'guest@example.com', items: [{ itemId: 4, quantity: 2 }],
    });
    request.flush({
      orderId: 85, status: 'Pending', estimatedPickupTime: '2026-12-29T18:00:00Z',
      totalPrice: 8, items: [{ name: 'French Fries', quantity: 2, unitPrice: 4 }],
    }, { status: 201, statusText: 'Created' });
    await fixture.fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/order-confirmation');
    const confirmation = fixture.routeNativeElement!;
    expect(confirmation.textContent).toContain('guest@example.com');
    expect(confirmation.querySelector('h1')?.textContent).toContain('Order confirmed');
    expect(confirmation.textContent).toContain('Order #85');
    expect(JSON.parse(sessionStorage.getItem(RECEIPT_KEY)!).order.orderId).toBe(85);
    expect(confirmation.textContent).toContain('Pending');
    expect(confirmation.textContent).toContain('2 × French Fries');
    expect(confirmation.querySelector('.total')?.textContent).toContain('$8.00');
    expect(cart.itemCount()).toBe(0);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it('keeps the cart and carries an existing email into account checkout', async () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({ itemId: 4, name: 'Fries', price: 3.5, category: 'Sides', description: null, imageUrl: null });
    const fixture = await RouterTestingHarness.create('/guest-checkout');
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.routeNativeElement!;
    const input = page.querySelector('input')!;
    input.value = 'sam@example.com';
    input.dispatchEvent(new Event('input'));
    page.querySelector('button')!.click();
    http.expectOne('/api/orders/guest').flush(null, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(page.textContent).toContain('You already have an account');
    page.querySelector<HTMLAnchorElement>('a[href="/checkout"]')!.click();
    await fixture.fixture.whenStable();
    http.expectOne('/api/account').flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(fixture.routeNativeElement!.querySelector<HTMLInputElement>('#login-email')!.value).toBe('sam@example.com');
    expect(cart.itemCount()).toBe(1);
  });

  it.each([201, 400, 403, 500])('keeps cart and email without a valid receipt (HTTP %i)', async status => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    const fixture = await RouterTestingHarness.create('/guest-checkout');
    const page = fixture.routeNativeElement!;
    const input = page.querySelector('input')!;
    input.value = 'guest@example.com';
    input.dispatchEvent(new Event('input'));
    page.querySelector('button')!.click();
    TestBed.inject(HttpTestingController).expectOne('/api/orders/guest')
      .flush({ orderId: 85, items: [{ name: 'Fries' }] }, { status, statusText: 'Test response' });
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    expect(page.querySelector('button')!.disabled).toBe(false);
    expect(input.value).toBe('guest@example.com');
    expect(TestBed.inject(Router).url).toBe('/guest-checkout');
    expect(cart.itemCount()).toBe(1);
    expect(new CartService().itemCount()).toBe(1);
  });

  async function openSignIn() {
    TestBed.inject(CartService).addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides', description: null, imageUrl: null,
    });
    const fixture = await RouterTestingHarness.create('/checkout');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/account').flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    const page = fixture.routeNativeElement!;
    const submit = (email: string, password: string) => {
      const inputs = page.querySelectorAll('input');
      inputs[0].value = email;
      inputs[1].value = password;
      inputs.forEach(input => input.dispatchEvent(new Event('input')));
      page.querySelector('button')!.click();
      fixture.detectChanges();
    };
    return { fixture, http, page, submit };
  }

  it('shows sign-in errors beside the fields and skips invalid requests', async () => {
    const { http, page, submit } = await openSignIn();
    expect(page.textContent).not.toContain('Enter your password');
    submit('', '');
    expect(page.querySelector('#login-email-help')?.textContent).toContain('Enter your email address');
    expect(page.querySelector('#password-help')?.textContent).toContain('Enter your password');
    submit('invalid', '   ');
    expect(page.querySelector('#login-email-help')?.textContent).toContain('Enter a valid email');
    expect(page.querySelector('#password')?.getAttribute('aria-invalid')).toBe('true');
    submit('alex@example.com', 'a'.repeat(73));
    expect(page.querySelector('#password-help')?.textContent).toContain('72 characters');
    http.expectNone('/api/login');
  });

  it('confirms sign-in only after a successful retry and keeps the cart until checkout', async () => {
    const { fixture, http, page, submit } = await openSignIn();
    submit('alex@example.com', 'wrong');
    http.expectOne('/api/login').flush(null, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Could not sign in');
    expect(page.querySelector('[role="status"]')).toBeNull();

    submit('alex@example.com', 'correct password');
    expect(page.querySelector('button')!.disabled).toBe(true);
    expect(page.querySelector('[role="status"]')).toBeNull();
    const login = http.expectOne('/api/login');
    expect(login.request.body).toEqual({ email: 'alex@example.com', password: 'correct password' });
    login.flush({ name: 'Alex Morgan', email: 'alex@example.com' });
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Signed in');
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.textContent).toContain('Place order');
    expect(TestBed.inject(CartService).itemCount()).toBe(1);

    page.querySelector('button')!.click();
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')).toBeNull();
    expect(page.querySelector<HTMLInputElement>('#password')!.value).toBe('');
    expect(page.textContent).toContain('Please sign in again');
    expect(TestBed.inject(CartService).itemCount()).toBe(1);
  });

  it.each(['/checkout', '/guest-checkout'])('blocks more than 99 of an item on %s', async route => {
    const item = { itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null };
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([{ item, quantity: 100 }]));
    const fixture = await RouterTestingHarness.create(route);
    if (route === '/checkout') {
      TestBed.inject(HttpTestingController).expectOne('/api/account')
        .flush({ name: 'Alex Morgan', email: 'alex@example.com' });
      fixture.detectChanges();
    }
    const page = fixture.routeNativeElement!;
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Reduce Fries to 99');
    expect(page.querySelector('button')!.disabled).toBe(true);
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    TestBed.inject(CartService).decreaseQuantity(4);
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.querySelector('button')!.disabled).toBe(false);
  });

  it('submits account checkout from the cart without asking for an email', async () => {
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
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/account').flush({ name: 'Alex Morgan', email: 'alex@example.com' });
    fixture.detectChanges();
    expect(page.textContent).toContain('Alex Morgan');
    expect(page.textContent).toContain('alex@example.com');
    expect(page.querySelector('input')).toBeNull();
    expect(page.querySelector('.total')?.textContent).toContain('$7.00');

    page.querySelector('button')!.click();
    const request = http.expectOne('/api/orders');
    expect(request.request.body).toEqual({ items: [{ itemId: 4, quantity: 2 }] });
    expect(cart.itemCount()).toBe(2);
    request.flush({ orderId: 45, status: 'Pending', estimatedPickupTime: '2026-12-30T15:00:00Z',
      totalPrice: 7, items: [{ name: 'Fries', quantity: 2, unitPrice: 3.5 }] }, { status: 201, statusText: 'Created' });
    await fixture.fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/order-confirmation');
    expect(fixture.routeNativeElement?.querySelector('h1')?.textContent).toContain('Order confirmed');
    expect(fixture.routeNativeElement?.textContent).toContain('Order #45');
    expect(JSON.parse(sessionStorage.getItem(RECEIPT_KEY)!)).toEqual({ orderId: 45 });
    expect(fixture.routeNativeElement?.textContent).toContain('alex@example.com');
    expect(fixture.routeNativeElement?.textContent).toContain('$7.00');
    expect(cart.itemCount()).toBe(0);
    expect(new CartService().itemCount()).toBe(0);
  });

  it('leaves the cart intact when confirmation is opened directly', async () => {
    const cart = TestBed.inject(CartService);
    cart.addItem({
      itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
      description: null, imageUrl: null,
    });
    const fixture = await RouterTestingHarness.create('/order-confirmation');
    expect(cart.itemCount()).toBe(1);
    expect(fixture.routeNativeElement?.textContent).toContain('Order details unavailable');
    expect(fixture.routeNativeElement?.querySelector('aside')).toBeNull();
  });
});
