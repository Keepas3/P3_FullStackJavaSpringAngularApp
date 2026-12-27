import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from '../app';
import { routes } from '../app.routes';
import { MenuItem } from '../models/menu-item.model';
import { CartService } from './cart.service';

describe('CartService', () => {
  const burger: MenuItem = {
    itemId: 1, name: 'Burger', price: 9.99, category: 'Burgers',
    description: null, imageUrl: null,
  };

  it('groups matching IDs and counts every serving', () => {
    const cart = TestBed.inject(CartService);
    expect(cart.itemCount()).toBe(0);
    cart.addItem(burger);
    cart.addItem({ ...burger });
    cart.addItem({ ...burger, itemId: 2, name: 'Veggie Burger' });

    expect(cart.items().map(line => line.quantity)).toEqual([2, 1]);
    expect(cart.itemCount()).toBe(3);
  });

  it('changes only the selected quantity and counts all servings', () => {
    const cart = TestBed.inject(CartService);
    cart.addItem(burger);
    cart.addItem({ ...burger, itemId: 2, name: 'Veggie Burger' });

    cart.increaseQuantity(2);
    expect(cart.items().map(line => line.quantity)).toEqual([1, 2]);
    expect(cart.itemCount()).toBe(3);

    cart.decreaseQuantity(2);
    expect(cart.items().map(line => line.quantity)).toEqual([1, 1]);
    expect(cart.itemCount()).toBe(2);
  });

  it('removes the last serving and ignores changes to a missing item', () => {
    const cart = TestBed.inject(CartService);
    cart.addItem(burger);
    cart.decreaseQuantity(burger.itemId);
    expect(cart.items()).toEqual([]);

    cart.decreaseQuantity(burger.itemId);
    cart.increaseQuantity(burger.itemId);
    cart.removeItem(burger.itemId);
    expect(cart.items()).toEqual([]);
    expect(cart.itemCount()).toBe(0);
  });

  it('removes every serving of one item and keeps other items', () => {
    const cart = TestBed.inject(CartService);
    cart.addItem(burger);
    cart.addItem(burger);
    cart.addItem({ ...burger, itemId: 2, name: 'Veggie Burger' });

    cart.removeItem(burger.itemId);
    expect(cart.items().map(line => line.item.itemId)).toEqual([2]);
    expect(cart.itemCount()).toBe(1);
  });

  it('resets the list and count when cleared', () => {
    const cart = TestBed.inject(CartService);
    cart.addItem(burger);
    cart.clear();
    expect(cart.items()).toEqual([]);
    expect(cart.itemCount()).toBe(0);
  });

  it('keeps the cart and updates the navigation count across pages', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const cart = TestBed.inject(CartService);
    const count = () => fixture.nativeElement.querySelector('.cart-link').textContent;

    fixture.detectChanges();
    await router.navigateByUrl('/menu');
    expect(count()).toContain('(0)');
    cart.addItem(burger);
    await fixture.whenStable();
    expect(count()).toContain('(1)');

    await router.navigateByUrl('/cart');
    await fixture.whenStable();
    expect(router.url).toBe('/cart');
    expect(cart.items()[0].item).toEqual(burger);
    expect(count()).toContain('(1)');

    cart.increaseQuantity(burger.itemId);
    await fixture.whenStable();
    expect(count()).toContain('(2)');
    cart.decreaseQuantity(burger.itemId);
    await fixture.whenStable();
    expect(count()).toContain('(1)');
    cart.removeItem(burger.itemId);
    await fixture.whenStable();
    expect(count()).toContain('(0)');
  });
});
