import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { Observable, tap } from "rxjs";

export interface Account {
    name: string;
    email: string;
}

@Injectable({ providedIn: 'root'})
export class AccountService {
    private readonly http = inject(HttpClient); 
    private readonly loggedIn = signal(false); 

    // pages read this, only the calls below change it
    readonly isLoggedIn = this.loggedIn.asReadonly(); 


    signIn(email: string, password: string): Observable<Account> {
        return this.http.post<Account>('/api/login', { email, password })
            .pipe(tap(() => this.loggedIn.set(true)));
    }

        getAccount(): Observable<Account> {
        return this.http.get<Account>('/api/account').pipe(tap({
            next: () => this.loggedIn.set(true),
            error: (error: HttpErrorResponse) => this.checkSession(error),
        }));
    }

    updateAccount(account: Account): Observable<Account> {
        return this.http.put<Account>('/api/account', account)
            .pipe(tap({ error: (error: HttpErrorResponse) => this.checkSession(error) }));
    }

    signOut(): Observable<void> {
        return this.http.post<void>('/api/logout', null)
            .pipe(tap(() => this.loggedIn.set(false)));
    }

    // 401 means the session has ended
    private checkSession(error: HttpErrorResponse): void {
        if (error.status === 401) this.loggedIn.set(false);
    }
}