import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { finalize, Observable, shareReplay, tap } from 'rxjs';
import { AuthService } from './auth.service';

export interface Account {
  name: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private pending?: Observable<Account>;

  readonly isLoggedIn = this.auth.isLoggedIn;
  readonly currentUser = this.auth.currentUser;

  signIn(email: string, password: string): Observable<Account> {
    return this.auth.login(email, password);
  }

  getAccount(): Observable<Account> {
    // On refresh the navbar and route guard can ask for the same session together.
    this.pending ??= this.http.get<Account>('/api/account').pipe(
      tap(account => this.auth.setCustomer(account)),
      finalize(() => this.pending = undefined),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    return this.pending;
  }

  updateAccount(account: Account): Observable<Account> {
    return this.http.put<Account>('/api/account', account).pipe(
      tap(updated => this.auth.setCustomer(updated)),
    );
  }

  signOut(): Observable<void> {
    return this.auth.logout();
  }
}
