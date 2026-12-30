import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OrderHistory } from './order-history';

describe('OrderHistory', () => {
  const order = {
    orderId: 7, status: 'Pending', totalPrice: 3.50,
    orderDate: '2026-12-30T14:00:00Z', estimatedPickupTime: '2026-12-30T14:20:00Z',
    items: [{ name: 'Fries', quantity: 1, unitPrice: 3.50 }],
  };

  function loadHistory() {
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
    ] });
    const fixture = TestBed.createComponent(OrderHistory);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const request = TestBed.inject(HttpTestingController).expectOne('/api/orders');
    return { fixture, page, request };
  }

  it('waits for the response before showing both empty messages and a menu link', () => {
    const { fixture, page, request } = loadHistory();
    expect(page.textContent).toContain('Loading your orders');
    expect(page.textContent).not.toContain('no current orders');
    expect(page.textContent).not.toContain('No previous orders');

    request.flush([]);
    fixture.detectChanges();
    expect(page.textContent).toContain('You have no current orders.');
    expect(page.textContent).toContain('No previous orders yet.');
    expect(page.querySelector('a[href="/menu"]')?.textContent).toContain('Browse the menu');
  });

  it('shows only the previous-orders message when an order is pending', () => {
    const { fixture, page, request } = loadHistory();
    request.flush([order]);
    fixture.detectChanges();
    expect(page.textContent).not.toContain('no current orders');
    expect(page.textContent).toContain('No previous orders yet.');
    expect(page.querySelector('a[href="/orders/7"]')?.textContent).toContain('Track order');
  });

  it('shows only the current-orders message when all orders are finished', () => {
    const { fixture, page, request } = loadHistory();
    request.flush([{ ...order, status: 'Completed' }, { ...order, orderId: 8, status: 'Cancelled' }]);
    fixture.detectChanges();
    expect(page.textContent).toContain('You have no current orders.');
    expect(page.textContent).not.toContain('No previous orders');
    expect(page.textContent).toContain('Completed');
    expect(page.textContent).toContain('Cancelled');
  });

  it('asks signed-out customers to sign in instead of showing an empty order history', () => {
    const { fixture, page, request } = loadHistory();
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(page.querySelector('a[href="/login"]')?.textContent).toContain('Sign in');
    expect(page.textContent).not.toContain('no current orders');
    expect(page.textContent).not.toContain('No previous orders');
  });

  it('reports a failed request without claiming there are no orders', () => {
    const { fixture, page, request } = loadHistory();
    request.flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not load your orders');
    expect(page.textContent).not.toContain('no current orders');
    expect(page.textContent).not.toContain('No previous orders');
  });
});
