import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AccountService } from './services/account.service';
import { CART_STORAGE_KEY, CartService } from './services/cart.service';

describe('App', () => {
  const burger = { itemId: 1, name: 'Double Cheeseburger', price: 9.99, category: 'Burgers',
    description: 'Two beef patties', imageUrl: null };
  const fries = { ...burger, itemId: 4, name: 'French Fries', price: 3.50, category: 'Sides' };
  const shake = { ...burger, itemId: 6, name: 'Strawberry Shake', price: 4.99, category: 'Drinks' };
  const menu = [burger, fries, shake];

  beforeEach(() => {
    localStorage.removeItem(CART_STORAGE_KEY);
    TestBed.configureTestingModule({ providers: [
      provideRouter(routes), provideHttpClient(), provideHttpClientTesting(),
    ] });
  });

  // afterEach(() => TestBed.inject(HttpTestingController).verify());
  afterEach(() => {
    const http = TestBed.inject(HttpTestingController); 
    // the navigation bar checks who is signed in whenever the app loads
    http.match('/api/account'); 
    http.verify(); 
  }); 

 it('shows Sign in or Account to match the session', async () => {
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    const link = () => fixture.nativeElement.querySelector('.user-link').textContent.trim();
    fixture.detectChanges();
    http.expectOne('/api/account').flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(link()).toBe('Sign in');

    const accounts = TestBed.inject(AccountService);
    accounts.signIn('alex@example.com', 'test password').subscribe();
    http.expectOne('/api/menu').flush([]);
    http.expectOne('/api/login').flush({ name: 'Alex Rivera', email: 'alex@example.com' });
    await fixture.whenStable();
    expect(link()).toBe('Account');

    accounts.signOut().subscribe();
    http.expectOne('/api/logout').flush(null);
    await fixture.whenStable();
    expect(link()).toBe('Sign in');
  });
  
  it('lets customers dismiss a saved cart warning without losing restored items', async () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([null, {
      item: { itemId: 4, name: 'Fries', price: 3.5, category: 'Sides',
        description: null, imageUrl: null },
      quantity: 2,
    }]));
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/cart');
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Some saved items');
    page.querySelector<HTMLButtonElement>('.storage-warning button')!.click();
    await fixture.whenStable();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.querySelector('.summary')?.textContent).toContain('$7.00');
  });

  it('shows the home page through the router', async () => {

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush(menu);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Order ahead for pickup');
  });

  it('uses current menu prices for the featured cards, combo and saved cart', async () => {
    const fixture = TestBed.createComponent(App);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    expect(page.textContent).toContain('Loading featured favorites');
    expect(page.querySelector('.combo')).toBeNull();

    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush([
      shake, { ...burger, itemId: 12, name: 'Chicken' }, fries,
      { ...burger, name: 'Classic Burger', price: 11.25, description: 'Fresh off the grill' },
    ]);
    await fixture.whenStable();

    const names = Array.from(page.querySelectorAll('article h3'), h => h.textContent);
    expect(names).toEqual(['Classic Burger', 'French Fries', 'Strawberry Shake']);
    expect(page.querySelector('article')?.textContent).toContain('Fresh off the grill');
    expect(page.querySelector('article')?.textContent).toContain('$11.25');
    const button = page.querySelector<HTMLButtonElement>('.combo button')!;
    expect(button.textContent).toContain('$19.74');
    button.click();
    expect(TestBed.inject(CartService).total()).toBe(19.74);
    expect(new CartService().total()).toBe(19.74);
  });

  it('keeps available favorites but hides an incomplete combo', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush([burger, shake]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('article')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('.combo')).toBeNull();
  });

  it('shows an empty message if the menu has no featured items', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush([]);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No featured favorites');
    expect(fixture.nativeElement.querySelector('.combo')).toBeNull();
  });

  it('shows an error and no ordering controls for unavailable favorites', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu')
      .flush(null, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain("couldn't load featured favorites");
    expect(fixture.nativeElement.querySelector('article, .combo')).toBeNull();
  });

  it('keeps one footer with restaurant details across routes', async () => {
    const fixture = TestBed.createComponent(App);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush(menu);
    await fixture.whenStable();
    expect(page.querySelector('footer .details')?.textContent).toContain('Opening hours');
    const footer = page.querySelector('footer')!;
    expect(footer.textContent).toContain('128 Willow Avenue');
    expect(footer.textContent).toContain('Westhaven, CA 90924');
    expect(footer.textContent).toContain('hello@restaurant.invalid');
    expect(footer.querySelectorAll('address')[1].textContent.trim()).toContain('(310) 555-0148');
    expect(footer.querySelector('a[href^="tel:"], a[href^="mailto:"]')).toBeNull();
    expect(footer.querySelector('nav, button')).toBeNull();
    page.querySelector<HTMLButtonElement>('.cart-link')!.click();
    await fixture.whenStable();
    page.querySelector<HTMLAnchorElement>('nav a[href="/cart"]')!.click();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toBe('Your cart');
    expect(page.querySelector('footer')?.textContent).toContain('Visit us');
    expect(page.querySelectorAll('.details')).toHaveLength(1);
    expect(page.querySelector('footer')).toBe(footer);
  });

  it('adds the combo at menu prices and keeps existing quantities after refresh', async () => {
    const fixture = TestBed.createComponent(App);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush(menu);
    await fixture.whenStable();
    page.querySelector<HTMLButtonElement>('[aria-label="Add French Fries to cart"]')!.click();
    const button = page.querySelector<HTMLButtonElement>('.combo button')!;
    expect(button.textContent).toContain('$18.48');
    button.click();
    await fixture.whenStable();
    expect(page.querySelector('.cart-link')?.textContent).toContain('(4)');
    expect(page.querySelector('.cart-notice')?.textContent).toContain('Combo added to cart');
    const restored = new CartService();
    expect(restored.items()).toHaveLength(3);
    expect(restored.items().find(line => line.item.itemId === 4)?.quantity).toBe(2);
    expect(restored.total()).toBe(21.98);
  });

  it('carries featured items and cart edits through guest checkout without signing in', async () => {
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const page: HTMLElement = fixture.nativeElement;
    const click = async (selector: string) => {
      page.querySelector<HTMLElement>(selector)!.click();
      await fixture.whenStable();
    };

    fixture.detectChanges();
    await router.navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush(menu);
    await fixture.whenStable();
    await click('[aria-label="Add Double Cheeseburger to cart"]');
    await click('[aria-label="Add French Fries to cart"]');
    await click('.cart-link');
    expect(router.url).toBe('/');
    expect(page.querySelector('.subtotal')?.textContent).toContain('$13.49');
    await click('nav a[href="/cart"]');
    expect(page.querySelector('app-mini-cart section')).toBeNull();
    expect(page.querySelector('.summary')?.textContent).toContain('$13.49');

    await click('[aria-label="Increase quantity of French Fries"]');
    expect(page.querySelector('.summary')?.textContent).toContain('$16.99');
    await click('[aria-label="Decrease quantity of Double Cheeseburger"]');
    expect(page.querySelector('.summary')?.textContent).not.toContain('Double Cheeseburger');
    expect(page.querySelector('.summary')?.textContent).toContain('$7.00');

    await click('a[href="/guest-checkout"]');
    expect(router.url).toBe('/guest-checkout');
    expect(page.querySelector('.total')?.textContent).toContain('$7.00');
    const email = page.querySelector<HTMLInputElement>('input[type="email"]')!;
    email.value = 'guest@example.com';
    email.dispatchEvent(new Event('input'));
    page.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    http.expectOne('/api/menu').flush([]);
    http.expectOne('/api/orders/guest').flush({
      orderId: 27, status: 'Pending', estimatedPickupTime: '2026-12-29T18:00:00Z',
      totalPrice: 7, items: [{ name: 'French Fries', unitPrice: 3.5, quantity: 2 }],
    }, { status: 201, statusText: 'Created' });
    await fixture.whenStable();

    expect(router.url).toBe('/order-confirmation');
    expect(page.textContent).toContain('guest@example.com');
    expect(page.textContent).toContain('2 × French Fries');
    expect(page.textContent).not.toContain('Double Cheeseburger');
    expect(page.querySelector('.total')?.textContent).toContain('$7.00');
    expect(page.querySelector('.cart-link')?.textContent).toContain('(0)');
    await click('.cart-link');
    expect(page.querySelector('app-mini-cart')?.textContent).toContain('Your cart is empty');
  });

  it('clears the cart and restores the saved items from the Undo popup', async () => {
    const fixture = TestBed.createComponent(App);
    const cart = TestBed.inject(CartService);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const burger = { itemId: 1, name: 'Burger', price: 9.99, category: 'Burgers',
      description: null, imageUrl: null };
    cart.addItem(burger);
    cart.addItem(burger);
    cart.addItem({ ...burger, itemId: 2, name: 'Fries', price: 3.50 });
    const original = cart.items();
    await TestBed.inject(Router).navigateByUrl('/cart');
    await fixture.whenStable();

    page.querySelector<HTMLButtonElement>('.cart-actions button')!.click();
    await fixture.whenStable();
    expect(page.textContent).toContain('Your cart is empty');
    expect(page.querySelector('.cart-actions button')).toBeNull();
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Cart cleared');

    page.querySelector<HTMLButtonElement>('[role="status"] button')!.click();
    await fixture.whenStable();
    expect(page.querySelector('[role="status"] button')).toBeNull();
    expect(page.querySelector('.cart-link')?.textContent).toContain('(3)');
    expect(page.querySelector('.summary')?.textContent).toContain('$23.48');
    expect(new CartService().items()).toEqual(original);
  });

  it('updates one cart confirmation and hides it when leaving the page', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/');
    TestBed.inject(HttpTestingController).expectOne('/api/menu').flush(menu);
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    const add = page.querySelector<HTMLButtonElement>('article button')!;
    const status = page.querySelector('[role="status"]')!;
    add.click();
    await fixture.whenStable();
    expect(status.textContent).toContain('Added to cart');
    expect(status.textContent).toContain(page.querySelector('article h3')!.textContent);
    expect(status.textContent).toContain('Qty 1');

    page.querySelector<HTMLButtonElement>('article [aria-label^="Increase"]')!.click();
    await fixture.whenStable();
    expect(status.textContent).toContain('Qty 2');
    expect(page.querySelector('.cart-link')?.textContent).toContain('(2)');
    expect(page.querySelector('article .quantity strong')?.textContent).toBe('2');
    expect(status.children.length).toBe(1);

    await router.navigateByUrl('/cart');
    await fixture.whenStable();
    expect(status.children.length).toBe(0);
  });
});
