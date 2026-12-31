import { TestBed } from '@angular/core/testing';
import { MenuItem } from '../../models/menu-item.model';
import { CART_STORAGE_KEY, CartService } from '../../services/cart.service';
import { MenuItemCard } from './menu-item-card';

describe('MenuItemCard', () => {
  beforeEach(() => localStorage.removeItem(CART_STORAGE_KEY));

  const fries: MenuItem = {
    itemId: 4, name: 'Fries', category: 'Sides', price: 3.5,
    description: 'Lightly salted', imageUrl: 'home/fries.jpg',
  };

  it('shows the supplied menu item and adds it to the shared cart', () => {
    const fixture = TestBed.createComponent(MenuItemCard);
    fixture.componentRef.setInput('item', fries);
    fixture.detectChanges();

    const card: HTMLElement = fixture.nativeElement;
    expect(card.querySelector('h3')?.textContent).toBe('Fries');
    expect(card.querySelector('strong')?.textContent).toBe('$3.50');
    expect(card.querySelector('img')?.getAttribute('src')).toBe(fries.imageUrl);
    expect(card.querySelector('p')?.textContent).toBe(fries.description);

    card.querySelector('button')!.click();
    fixture.detectChanges();
    expect(card.querySelector('button')?.textContent).toContain('Add to cart');
    expect(card.querySelector('.quantity')).toBeNull();
    expect(TestBed.inject(CartService).items()).toEqual([{ item: fries, quantity: 1 }]);
  });

  it('adjusts the featured quantity, removes at zero and supports Undo', () => {
    const fixture = TestBed.createComponent(MenuItemCard);
    fixture.componentRef.setInput('item', fries);
    fixture.componentRef.setInput('showQuantityControls', true);
    fixture.detectChanges();
    const cart = TestBed.inject(CartService);
    const card: HTMLElement = fixture.nativeElement;
    const click = (label: string) => {
      card.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
      fixture.detectChanges();
    };

    click('Add Fries to cart');
    click('Increase quantity of Fries');
    expect(card.querySelector('.quantity strong')?.textContent).toBe('2');
    expect(new CartService().total()).toBe(7);
    click('Decrease quantity of Fries');
    expect(cart.itemCount()).toBe(1);
    click('Decrease quantity of Fries');
    expect(card.querySelector('button')?.textContent).toContain('Add to cart');
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull();

    cart.undoRemoval();
    fixture.detectChanges();
    expect(card.querySelector('.quantity strong')?.textContent).toBe('1');
    expect(new CartService().items()).toEqual([{ item: fries, quantity: 1 }]);
  });

  it('keeps keyboard focus on the card when adding or removing the last serving', async () => {
    const fixture = TestBed.createComponent(MenuItemCard);
    fixture.componentRef.setInput('item', fries);
    fixture.componentRef.setInput('showQuantityControls', true);
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement;
    const activate = async () => {
      const button = card.querySelector('button')!;
      button.focus();
      button.click();
      await fixture.whenStable();
    };

    await activate();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Increase quantity of Fries');
    await activate();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Add Fries to cart');
  });

  it('shows only the matching saved quantity and reacts to cart changes', () => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([
      { item: { ...fries, itemId: 1 }, quantity: 3 },
      { item: fries, quantity: 2 },
    ]));
    const fixture = TestBed.createComponent(MenuItemCard);
    fixture.componentRef.setInput('item', fries);
    fixture.componentRef.setInput('showQuantityControls', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.quantity strong').textContent).toBe('2');
    TestBed.inject(CartService).clearWithUndo();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').textContent).toContain('Add to cart');
  });

  it('omits missing photos and descriptions', () => {
    const fixture = TestBed.createComponent(MenuItemCard);
    fixture.componentRef.setInput('item', { ...fries, description: null, imageUrl: null });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img, p')).toBeNull();
    expect(fixture.nativeElement.querySelector('button').getAttribute('aria-label'))
      .toBe('Add Fries to cart');
  });
});
