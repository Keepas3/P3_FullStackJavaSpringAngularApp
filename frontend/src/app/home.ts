import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItem } from './models/menu-item.model';
import { CartService } from './services/cart.service';

@Component({
  selector: 'app-home',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly cart = inject(CartService);
  protected readonly categories = ['All items', 'Burgers', 'Sides', 'Drinks'];
  protected readonly selectedCategory = signal('All items');

  // These three samples match the initial Flyway menu until the menu API is available.
  private readonly featured: MenuItem[] = [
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

  protected readonly visibleItems = computed(() => {
    const category = this.selectedCategory();
    return category === 'All items'
      ? this.featured
      : this.featured.filter(item => item.category === category);
  });
}
