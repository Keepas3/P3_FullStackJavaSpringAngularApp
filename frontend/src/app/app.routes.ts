import { Routes } from '@angular/router';
import { Home } from './home';
import { Menu } from './pages/menu/menu';
import { GuestCheckout } from './pages/guest-checkout/guest-checkout';
import { OrderConfirmation } from './pages/order-confirmation/order-confirmation';
import { Cart } from './pages/cart/cart';
import { Login } from './pages/login-register/login-register';
import { Account } from './pages/account/account';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'menu', component: Menu},
    { path: 'guest-checkout', component: GuestCheckout},
    { path: 'order-confirmation', component: OrderConfirmation },
    { path: 'cart', component: Cart},
    { path: 'login', component: Login},
    { path: 'account', component: Account},
    { path: '**', redirectTo: '' },
];
