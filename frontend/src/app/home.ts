import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CartService } from './services/cart.service';
import { RouterLink } from '@angular/router';
import { MenuItem } from './models/menu-item.model';
import { MenuItemCard } from './components/menu-item-card/menu-item-card';

@Component({
  selector: 'app-home',
  imports: [CurrencyPipe, MenuItemCard, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly cart = inject(CartService);
  // These three samples match the initial Flyway menu until the menu API is available.
  protected readonly featured: MenuItem[] = [
    {
      itemId: 1, name: 'Double Cheeseburger', price: 9.99, category: 'Burgers',
      description: 'Two beef patties with melted cheese and pickles.',
      imageUrl: 'home/cheeseburger.jpg',
    },
    {
      itemId: 4, name: 'French Fries', price: 3.50, category: 'Sides',
      description: 'Golden, crispy and lightly salted.',
      imageUrl: 'home/fries.jpg',
    },
    {
      itemId: 6, name: 'Strawberry Shake', price: 4.99, category: 'Drinks',
      description: 'Thick and creamy strawberry milkshake.',
      imageUrl: 'home/shake.jpg',
    },
  ];

  protected readonly combo = this.featured.filter(item => [1, 4, 6].includes(item.itemId));
  protected readonly comboPrice = this.combo.reduce(
    (cents, item) => cents + Math.round(item.price * 100), 0
  ) / 100;
}
