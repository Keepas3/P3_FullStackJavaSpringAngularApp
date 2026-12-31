import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { Home } from './home';
import { Menu } from './pages/menu/menu';
import { Checkout } from './pages/checkout/checkout';
import { OrderConfirmation } from './pages/order-confirmation/order-confirmation';
import { Cart } from './pages/cart/cart';
import { Login } from './pages/login-register/login-register';
import { Account } from './pages/account/account';
import { OrderTracking } from './pages/order-tracking/order-tracking';
import { EditOrder } from './pages/edit-order/edit-order';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'menu', component: Menu},
    { path: 'checkout', component: Checkout, data: { account: true } },
    { path: 'guest-checkout', component: Checkout },
    { path: 'order-confirmation', component: OrderConfirmation },
    { path: 'cart', component: Cart},
    { path: 'login', component: Login},
    { path: 'account', component: Account, canActivate: [authGuard]},
    { path: 'track/:token', component: OrderTracking },
    { path: 'orders/:orderId', component: OrderTracking, canActivate: [authGuard] },
    { path: 'orders/:orderId/edit', component: EditOrder, canActivate: [authGuard] },
    { path: '**', redirectTo: '' },
];