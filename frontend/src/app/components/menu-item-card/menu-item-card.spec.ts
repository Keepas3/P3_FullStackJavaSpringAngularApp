import { TestBed } from '@angular/core/testing';
import { MenuItem } from '../../models/menu-item.model';
import { CartService } from '../../services/cart.service';
import { MenuItemCard } from './menu-item-card';

describe('MenuItemCard', () => {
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
    expect(TestBed.inject(CartService).items()).toEqual([{ item: fries, quantity: 1 }]);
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
