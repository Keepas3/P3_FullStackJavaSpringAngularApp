import { Routes } from '@angular/router';
import { Home } from './home';
import { Menu } from './pages/menu/menu';
import { Checkout } from './pages/checkout/checkout';
import { User } from './models/user.model';
import { OrderConfirmation } from './pages/order-confirmation/order-confirmation';
import { Cart } from './pages/cart/cart';
import { Login } from './pages/login-register/login-register';
import { Account } from './pages/account/account';
import { OrderTracking } from './pages/order-tracking/order-tracking';

// Preview only until sign-in provides the current customer.
const sampleCustomer: User = { userId: 1, name: 'Alex Morgan', email: 'alex@example.com' };

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'menu', component: Menu},
    { path: 'checkout', component: Checkout, data: { customer: sampleCustomer } },
    { path: 'guest-checkout', component: Checkout },
    { path: 'order-confirmation', component: OrderConfirmation },
    { path: 'cart', component: Cart},
    { path: 'login', component: Login},
    { path: 'account', component: Account},
    { path: 'track/:token', component: OrderTracking },
    { path: 'orders/:orderId', component: OrderTracking },
    { path: '**', redirectTo: '' },
];
