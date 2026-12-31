import { Component, inject, signal } from "@angular/core";
import { AccountService } from "../../services/account.service";
import { Router, RouterLink } from "@angular/router";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { HttpErrorResponse } from "@angular/common/http";
import { OrderHistory } from "./order-history/order-history";

@Component({
  selector: 'app-account',
  imports: [OrderHistory, ReactiveFormsModule, RouterLink],
  templateUrl: './account.html',
  styleUrl: './account.css',
})

export class Account{
    private readonly accounts = inject(AccountService); 
    private readonly router = inject(Router); 

    protected readonly updatedOrderId =
        (this.router.currentNavigation()?.extras.info as { updatedOrderId?: number } | undefined)?.updatedOrderId;
    protected readonly state = signal<'ready' | 'signed-out'>('ready');
    protected readonly saving = signal(false); 
    protected readonly message = signal(''); 
    protected readonly error = signal(''); 

    protected readonly form = new FormGroup({
        name: new FormControl('', {
            nonNullable: true, 
            validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)], 
        }), 
        email: new FormControl('', {
            nonNullable: true, 
            validators: [Validators.required, Validators.email, Validators.pattern(/@[^@]+\.[a-z0-9-]{2,}$/i), Validators.maxLength(254)],
        }),
    }); 

    constructor() {
        // The route guard has already loaded the signed-in customer.
        const account = this.accounts.currentUser();
        if (account) this.form.setValue({ name: account.name, email: account.email });
        else this.state.set('signed-out');
    }

    protected save(): void {
        this.message.set(''); 
        this.error.set(''); 
        this.form.markAllAsTouched(); 
        if (this.form.invalid || this.saving()) return; 

        this.saving.set(true); 
        this.accounts.updateAccount(this.form.getRawValue()).subscribe({
            next: account => {
                this.form.setValue({ name: account.name, email: account.email });
                this.message.set('Changes saved.');
                this.saving.set(false);
            }, 
            error: (response: HttpErrorResponse) => {
                this.saving.set(false); 
                if (response.status === 401) this.state.set('signed-out'); 
                else if (response.status === 409) this.error.set('That email is already in use.'); 
                else if (response.status === 400 && response.error?.errors?.email) {
                    this.form.controls.email.setErrors({ email: true });
                }
                else if (response.status === 400) this.error.set('Check your name and email.'); 
                else this.error.set('We could not save your changes. Try again.');
            },
        });
    }

    protected signOut(): void {
        this.error.set(''); 
        this.accounts.signOut().subscribe({
            next: () => this.router.navigate(['/']), 
            error: () => this.error.set('We could not sign you out. Try again.'), 
        });
    }
}