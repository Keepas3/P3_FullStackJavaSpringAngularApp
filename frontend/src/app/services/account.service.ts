import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";

export interface Account {
    name: string;
    email: string;
}

@Injectable({ providedIn: 'root'})
export class AccountService {
    private readonly http = inject(HttpClient); 

    signIn(email: string, password: string): Observable<Account> {
        return this.http.post<Account>('/api/login', { email, password });
    }

    getAccount(): Observable<Account> {
        return this.http.get<Account>('/api/account'); 
    }

    updateAccount(account: Account): Observable<Account> {
        return this.http.put<Account>('api/account', account); 
    }

    signOut(): Observable<void> {
        return this.http.post<void>('/api/logout', null); 
    }
}