import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from '../app';
import { routes } from '../app.routes';
import { MenuItem } from '../models/menu-item.model';
import { vi } from 'vitest';
import { CART_STORAGE_KEY, CartService } from './cart.service';

describe('CartService', () => {
  beforeEach(() => localStorage.removeItem(CART_STORAGE_KEY));

  const burger: MenuItem = {
    itemId: 1, name: 'Burger', price: 9.99, category: 'Burgers',
    description: null, imageUrl: null,
  };

  it('restores changed quantities and recalculates totals without replaying the popup', () => {
    const cart = new CartService();
    cart.addItem(burger);
    cart.increaseQuantity(1);
    cart.addItem({ ...burger, itemId: 2, name: 'Fries', price: 3.50 });

    // A fresh service reads the same browser storage as a page reload.
    const restored = new CartService();
    expect(restored.itemCount()).toBe(3);
    expect(restored.total()).toBe(23.48);
    expect(restored.lastAdded()).toBeNull();

    restored.decreaseQuantity(1);
    restored.removeItem(2);
    expect(new CartService().items()).toEqual([{ item: burger, quantity: 1 }]);
  });

  it('deletes saved items when the last serving is removed or the cart is cleared', () => {
    const cart = new CartService();
    cart.addItem(burger);
    expect(localStorage.getItem(CART_STORAGE_KEY)).not.toBeNull();
    cart.decreaseQuantity(1);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();

    cart.addItem(burger);
    cart.clear();
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
    expect(new CartService().items()).toEqual([]);
  });

  it('ignores broken storage and invalid cart entries', () => {
    localStorage.setItem(CART_STORAGE_KEY, 'bad JSON');
    expect(new CartService().items()).toEqual([]);
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([
      null, { item: burger, quantity: -1 }, { item: burger, quantity: 2 },
    ]));
    expect(new CartService().itemCount()).toBe(2);
  });

  it('keeps the cart usable when browser storage is blocked', () => {
    vi.stubGlobal('localStorage', undefined);
    try {
      const cart = new CartService();
      cart.addItem(burger);
      expect(cart.total()).toBe(9.99);
      cart.clear();
      expect(cart.itemCount()).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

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
