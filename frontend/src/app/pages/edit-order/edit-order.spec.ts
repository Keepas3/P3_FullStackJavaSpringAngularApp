import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../app.routes';

describe('Order edit feedback', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const order = {
    orderId: 42, status: 'Pending', totalPrice: 3.5,
    orderDate: '2026-12-01T12:00:00', estimatedPickupTime: '2026-12-01T12:20:00',
    items: [{ itemId: 4, name: 'Fries', quantity: 1, unitPrice: 3.5 }],
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  async function confirmSession() {
    const request = await vi.waitFor(() => http.expectOne('/api/account'));
    request.flush({ name: 'Sam', email: 'sam@example.com' });
  }

  async function saveEdit() {
    const navigation = harness.navigateByUrl('/orders/42/edit');
    await confirmSession();
    await navigation;
    http.expectOne('/api/orders/42').flush(order);
    http.expectOne('/api/menu').flush([{ itemId: 4, name: 'Fries', price: 3.5 }]);
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    page.querySelector<HTMLButtonElement>('[aria-label^="Increase"]')!.click();
    harness.detectChanges();
    page.querySelector<HTMLButtonElement>('button.btn-primary')!.click();
    harness.detectChanges();
    expect(page.textContent).not.toContain('updated successfully');
    return http.expectOne({ method: 'PUT', url: '/api/orders/42' });
  }

  async function loadAccount() {
    await confirmSession();
    await harness.fixture.whenStable();
    harness.detectChanges();
    http.expectOne('/api/orders').flush([order]);
    harness.detectChanges();
  }

  it('confirms the saved order on the account page', async () => {
    const request = await saveEdit();
    expect(request.request.body.items).toEqual([{ itemId: 4, quantity: 2 }]);
    request.flush({ ...order, totalPrice: 7, items: [{ ...order.items[0], quantity: 2 }] });
    await loadAccount();
    expect(harness.routeNativeElement?.querySelector('[role="status"]')?.textContent)
      .toContain('Order #42 updated successfully.');
  });

  it('keeps the edit page open with an error if saving fails', async () => {
    const request = await saveEdit();
    request.flush(null, { status: 500, statusText: 'Server error' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('could not save');
    expect(harness.routeNativeElement?.textContent).not.toContain('updated successfully');
  });

  it('shows no confirmation on a normal account visit', async () => {
    const navigation = harness.navigateByUrl('/account');
    await loadAccount();
    await navigation;
    expect(harness.routeNativeElement?.textContent).not.toContain('updated successfully');
  });
});
