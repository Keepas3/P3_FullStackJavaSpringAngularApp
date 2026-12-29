import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { User } from '../../models/user.model';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-checkout',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);
  protected readonly customer: User | undefined = inject(ActivatedRoute).snapshot.data['customer'];
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });

  protected async previewOrder(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.cart.itemCount()) return;
    if (!this.customer) {
      this.email.markAsTouched();
      if (this.email.invalid) return;
    }

    // Navigation info keeps the email out of the URL and browser history.
    const submittedItems = this.cart.items();
    const confirmed = await this.router.navigate(['/order-confirmation'], {
      info: this.customer?.email ?? this.email.value,
    });
    if (confirmed && this.cart.items() === submittedItems) {
      this.cart.clear();
    }
  }
}
