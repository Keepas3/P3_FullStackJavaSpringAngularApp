import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-login-register',
  imports: [RouterLink],
  templateUrl: './login-register.html',
  styleUrl: './login-register.css',
})
export class Login {
  readonly mode = signal<'login' | 'register'>('login');
}