import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CART_STORAGE_KEY, CartService } from '../../services/cart.service';
import { MenuService } from '../../services/menu.service';
import { Menu } from './menu';

describe('Menu', () => {
  const getMenu = vi.fn();

  beforeEach(() => {
    localStorage.removeItem(CART_STORAGE_KEY);
    getMenu.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: MenuService, useValue: { getMenu } }] });
  });

  it('shows an empty menu without filters or item cards when no items are available', () => {
    getMenu.mockReturnValue(of([]));
    const fixture = TestBed.createComponent(Menu);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.textContent).toContain('No menu items yet.');
    expect(page.querySelector('.filters, article, [role="alert"]')).toBeNull();
  });

  it('filters the loaded items and returns to the full menu without losing the cart', () => {
    const tea = { itemId: 1, name: 'Iced Tea', category: 'Drinks', price: 2.49 };
    getMenu.mockReturnValue(of([
      tea, { ...tea, itemId: 2, name: 'Latte' },
      { ...tea, itemId: 3, name: 'Penne', category: 'Mains' },
    ]));
    const fixture = TestBed.createComponent(Menu);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const filters = Array.from(page.querySelectorAll<HTMLButtonElement>('.filters button'));
    expect(filters.map(button => button.textContent)).toEqual(['All items', 'Mains', 'Drinks']);
    filters[2].click();
    fixture.detectChanges();
    expect(filters[2].getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelectorAll('article')).toHaveLength(2);
    expect(page.textContent).not.toContain('Penne');
    page.querySelector<HTMLButtonElement>('article button')!.click();
    filters[0].click();
    fixture.detectChanges();
    expect(page.querySelectorAll('article')).toHaveLength(3);
    expect(TestBed.inject(CartService).items()[0].item.name).toBe('Iced Tea');
    expect(getMenu).toHaveBeenCalledTimes(1);
  });

  it('includes a new category from the database without adding empty categories', () => {
    getMenu.mockReturnValue(of([{ itemId: 7, name: 'Chili', category: 'Specials', price: 5 }]));
    const fixture = TestBed.createComponent(Menu);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Specials');
    expect(fixture.nativeElement.querySelectorAll('.filters button')).toHaveLength(2);
  });
});
