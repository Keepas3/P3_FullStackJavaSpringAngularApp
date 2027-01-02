import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AccountService } from '../../services/account.service';
import { RECEIPT_KEY, saveReceipt } from '../../services/receipt';
import { OrderConfirmation } from './order-confirmation';

describe('Confirmation refresh', () => {
  const receipt = {
    email: 'alex@example.com',
    order: {
      orderId: 45, status: 'Pending', totalPrice: 7,
      orderDate: '2026-12-30T14:40:00Z', estimatedPickupTime: '2026-12-30T15:00:00Z',
      items: [{ itemId: 4, name: 'Fries', quantity: 2, unitPrice: 3.5 }],
    },
  };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'order-confirmation', component: OrderConfirmation }]),
      provideHttpClient(), provideHttpClientTesting(),
    ] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    sessionStorage.removeItem(RECEIPT_KEY);
    http.verify();
  });

  async function refresh(receiptId = 45) {
    const fixture = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigate(['/order-confirmation'], { state: { receiptId } });
    fixture.detectChanges();
    return fixture;
  }

  it('restores a guest receipt without any HTTP requests', async () => {
    saveReceipt(receipt, false);
    const fixture = await refresh();
    expect(fixture.routeNativeElement?.textContent).toContain('Order #45');
    expect(fixture.routeNativeElement?.textContent).toContain('alex@example.com');
    expect(fixture.routeNativeElement?.textContent).toContain('$7.00');
  });

  it('uses only GET requests to restore a signed-in receipt', async () => {
    saveReceipt(receipt, true);
    const fixture = await refresh();
    http.expectOne({ method: 'GET', url: '/api/account' }).flush({ email: receipt.email });
    http.expectOne({ method: 'GET', url: '/api/orders/45' }).flush(receipt.order);
    fixture.detectChanges();
    expect(fixture.routeNativeElement?.textContent).toContain('Order #45');
    expect(fixture.routeNativeElement?.textContent).toContain(receipt.email);
  });

  it('hides the receipt when another account cannot access the order', async () => {
    saveReceipt(receipt, true);
    const fixture = await refresh();
    http.expectOne('/api/account').flush({ email: 'other@example.com' });
    http.expectOne('/api/orders/45').flush(null, { status: 404, statusText: 'Not found' });
    fixture.detectChanges();
    expect(fixture.routeNativeElement?.textContent).toContain('Order details unavailable');
  });

  it('clears the saved receipt on sign out', () => {
    saveReceipt(receipt, true);
    TestBed.inject(AccountService).signOut().subscribe();
    http.expectOne('/api/logout').flush(null);
    expect(sessionStorage.getItem(RECEIPT_KEY)).toBeNull();
  });

  it('ignores damaged storage', async () => {
    sessionStorage.setItem(RECEIPT_KEY, '{');
    expect((await refresh()).routeNativeElement?.textContent).toContain('Order details unavailable');
  });

  it('never substitutes a later order for an earlier receipt', async () => {
    saveReceipt(receipt, false);
    expect((await refresh(12)).routeNativeElement?.textContent).toContain('Order details unavailable');
  });
});
