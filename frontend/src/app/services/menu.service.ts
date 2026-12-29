import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MenuItem } from '../models/menu-item.model';

@Injectable({ providedIn: 'root'})
export class MenuService {
    private readonly http = inject(HttpClient);

    getMenu(category?: string): Observable<MenuItem[]> {
        const params: Record<string, string> = category ? { category } : {};
        return this.http.get<MenuItem[]>('/api/menu', { params});
    }
}