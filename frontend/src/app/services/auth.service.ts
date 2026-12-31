import { HttpClient, HttpXsrfTokenExtractor } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { User } from '../models/user.model';
import { MenuService } from './menu.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly xsrf = inject(HttpXsrfTokenExtractor);
  private readonly menu = inject(MenuService);

  readonly currentUser = signal<User | null>(null);

  login(email: string, password: string): Observable<User> {
    return this.withCsrf(() =>
      this.http.post<User>('/api/login', { email, password })
    ).pipe(tap(user => this.currentUser.set(user)));
  }

  register(name: string, email: string, password: string): Observable<User> {
    return this.withCsrf(() =>
      this.http.post<User>('/api/register', { name, email, password })
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>('/api/logout', null).pipe(
      tap(() => this.currentUser.set(null))
    );
  }

  private withCsrf<T>(submit: () => Observable<T>): Observable<T> {
    return this.xsrf.getToken() ? submit() : this.menu.getMenu().pipe(switchMap(submit));
  }
}