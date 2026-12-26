import { Routes } from '@angular/router';
import { Home } from './home';
import { Component } from '@angular/core';

// This is just temp. 
@Component({
    template: '<p style="padding: 48px 72px">This page is coming soon.</p>',
})
class ComingSoon {}
export const routes: Routes = [
    { path: '', component: Home }, 
    { path: 'menu', component: ComingSoon }, 
    { path: 'cart', component: ComingSoon },
    { path: 'login', component: ComingSoon },
    { path: 'account', component: ComingSoon },
    { path: '**', redirectTo: '' },
];
