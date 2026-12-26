import { Component, input } from '@angular/core'; 
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
    selector: 'app-navigation', 
    imports: [RouterLink, RouterLinkActive], 
    templateUrl: './navigation.html', 
    styleUrl: './navigation.css',
})
export class Navigation {
    // this is just a temp. default until the auth and cart services exist
    readonly isLoggedIn = input(false); 
    readonly cartCount = input(0);  
}