import { HttpClient, HttpXsrfTokenExtractor } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { switchMap, Observable } from 'rxjs';
import { CartItem } from './cart.service';
import { MenuService } from './menu.service';

export interface OrderActivity {
  eventId: string;
  orderId: number;
  type: 'ORDER_CREATED' | 'ORDER_UPDATED' | 'ORDER_CANCELLED';
  occurredAt: string;
}

export interface OrderResponse {
  orderId: number;
  orderDate: string;
  estimatedPickupTime: string;
  status: string;
  totalPrice: number;
  items: { itemId: number; name: string; quantity: number; unitPrice: number }[];
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly xsrf = inject(HttpXsrfTokenExtractor);
  private readonly menu = inject(MenuService);

  placeGuestOrder(email: string, cart: readonly CartItem[]) {
    return this.submit('/api/orders/guest', cart, { email });
  }

  placeOrder(cart: readonly CartItem[]) {
    return this.submit('/api/orders', cart, {});
  }

  private submit(url: string, cart: readonly CartItem[], contact: { email?: string }) {
    const items = cart.map(line => ({ itemId: line.item.itemId, quantity: line.quantity }));
    // A customer can reach checkout from Home without first visiting Menu.
    // Spring sets the XSRF cookie on a GET and Angular sends it with the POST.
    const submit = () => this.http.post<OrderResponse>(url, { ...contact, items });
    return this.xsrf.getToken() ? submit() : this.menu.getMenu().pipe(switchMap(submit));
  }

  // only pending orders can be changed, the server sets the prices and total
  updateOrder(orderId: number, items: { itemId: number; quantity: number }[]) {
    return this.http.put<OrderResponse>(`/api/orders/${orderId}`, { items }); 
  }

  // the server only cancels pending orders and keeps them in history
  cancelOrder(orderId: number) {
    return this.http.delete<void>(`/api/orders/${orderId}`);
  } 
  
  // this is only for signed-in customers, the session cookie says who is asking
  getHistory(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>('/api/orders');
  }
  getOrder(orderId: string): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`/api/orders/${encodeURIComponent(orderId)}`);
  }
  
  cancelGuestOrder(token: string) {
    return this.http.delete<void>(`/api/orders/track/${encodeURIComponent(token)}`);
  }

  getActivity(orderId: number, token: string | null): Observable<OrderActivity[]> {
    const path = token === null ? orderId : `track/${encodeURIComponent(token)}`;
    return this.http.get<OrderActivity[]>(`/api/orders/${path}/activity`);
  }

  trackGuestOrder(token: string): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`/api/orders/track/${encodeURIComponent(token)}`);
  }
}
