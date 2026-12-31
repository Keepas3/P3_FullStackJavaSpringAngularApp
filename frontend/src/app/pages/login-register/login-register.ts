import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, switchMap } from 'rxjs';
import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-login-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login-register.html',
  styleUrl: './login-register.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);

  readonly mode = signal<'login' | 'register'>('login');
  protected readonly submitting = signal(false);
  private readonly entry = this.router.currentNavigation()?.extras.info as {
    sessionCheckFailed?: boolean;
    trackingOrderId?: string;
  } | undefined;
  protected readonly error = signal(this.entry?.sessionCheckFailed
    ? 'We could not check your session. Please try again.'
    : '');

  protected readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.pattern(/@[^@]+\.[a-z0-9-]{2,}$/i), Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(72)],
    }),
  });

  protected readonly registerForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.pattern(/@[^@]+\.[a-z0-9-]{2,}$/i), Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.minLength(8), Validators.maxLength(72)],
    }),
  });

  protected setMode(mode: 'login' | 'register'): void {
    this.mode.set(mode);
    this.error.set('');
  }

  protected signIn(): void {
    if (this.loginForm.invalid) {
      this.error.set('');
      this.loginForm.markAllAsTouched();
      return;
    }
    const { email, password } = this.loginForm.getRawValue();
    this.submit(this.auth.login(email, password), 'Email or password is incorrect.');
  }

  protected createAccount(): void {
    if (this.registerForm.invalid) {
      this.error.set('');
      this.registerForm.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.registerForm.getRawValue();
    // registering doesn't sign the user in, so log in right after
    const request = this.auth.register(name, email, password).pipe(
      switchMap(() => this.auth.login(email, password)),
    );
    this.submit(request, 'Check your details and try again.');
  }

  private submit(request: Observable<User>, badRequestMessage: string): void {
    if (this.submitting()) return;
    this.error.set('');
    this.submitting.set(true);

    request.subscribe({
      next: () => {
        const orderId = this.entry?.trackingOrderId;
        if (orderId && this.mode() === 'login') {
          this.router.navigate(['/orders', orderId]);
          return;
        }
        this.router.navigate([this.cart.itemCount() ? '/checkout' : '/account']);
      },
      error: (response: HttpErrorResponse) => {
        this.submitting.set(false);
        if (response.status === 400 && response.error?.errors?.email && this.mode() === 'register') {
          this.registerForm.controls.email.setErrors({ email: true });
          this.registerForm.controls.email.markAsTouched();
        } else if (response.status === 400) this.error.set(badRequestMessage);
        else if (response.status === 409 && this.mode() === 'register') {
          const email = this.registerForm.controls.email;
          email.setErrors({ duplicate: true });
          email.markAsTouched();
        } else this.error.set('Something went wrong. Try again.');
      },
    });
  }
}