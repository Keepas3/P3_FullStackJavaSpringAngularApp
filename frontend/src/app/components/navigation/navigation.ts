import { Component, input } from '@angular/core'; 
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MiniCart } from '../mini-cart/mini-cart';

@Component({
    selector: 'app-navigation', 
    imports: [RouterLink, RouterLinkActive, MiniCart],
    templateUrl: './navigation.html', 
    styleUrl: './navigation.css',
})
export class Navigation {
    readonly isLoggedIn = input(false);
}
