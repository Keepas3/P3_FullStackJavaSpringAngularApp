import { Component, inject, input } from '@angular/core'; 
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MiniCart } from '../mini-cart/mini-cart';
import { AccountService } from '../../services/account.service';

@Component({
    selector: 'app-navigation', 
    imports: [RouterLink, RouterLinkActive, MiniCart],
    templateUrl: './navigation.html', 
    styleUrl: './navigation.css',
})
export class Navigation {
    private readonly accounts = inject(AccountService); 
    protected readonly isLoggedIn = this.accounts.isLoggedIn;

    constructor() {
        // the session cookie surives a refresh, so we ask the server who is signed in
        // a 401 just means nobday is, so there is nothing to show
        this.accounts.getAccount().subscribe({ error: () => {} }); 
    }
}
