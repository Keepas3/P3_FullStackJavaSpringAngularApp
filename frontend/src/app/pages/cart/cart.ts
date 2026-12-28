import { Component, inject } from "@angular/core";
import {CartService} from '../../services/cart.service';
import { RouterLink } from '@angular/router';
import {CurrencyPipe} from '@angular/common';
@Component({
    selector: 'app-cart',
    templateUrl: './cart.html',
    imports: [RouterLink, CurrencyPipe],
    styleUrl: './cart.css',
})

export class Cart{
    protected readonly cart = inject(CartService);
}