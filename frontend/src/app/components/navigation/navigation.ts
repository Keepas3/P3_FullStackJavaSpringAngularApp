import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MiniCart } from '../mini-cart/mini-cart';
import { AccountService } from '../../services/account.service';
import { ThemeService } from '../../services/theme.service';

@Component({
    selector: 'app-navigation',
    imports: [RouterLink, RouterLinkActive, MiniCart],
    templateUrl: './navigation.html',
    styleUrl: './navigation.css',
})
export class Navigation {
    private readonly accounts = inject(AccountService);
    protected readonly isLoggedIn = this.accounts.isLoggedIn;
    protected readonly theme = inject(ThemeService);

    constructor() {
        // Restore the session after a refresh. Guests can keep browsing.
        this.accounts.getAccount().subscribe({ error: () => {} });
    }
}
