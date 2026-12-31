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
    expect(page.querySelector('.notice')).toBeNull();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not load your orders');
    expect(page.textContent).not.toContain('no current orders');
    expect(page.textContent).not.toContain('No previous orders');
  });

  function startCancel() {
    const { fixture, page, request } = loadHistory();
    request.flush([order]);
    fixture.detectChanges();
    const click = (text: string) => {
      Array.from(page.querySelectorAll('button'))
        .find(button => button.textContent?.trim() === text)!.click();
      fixture.detectChanges();
    };
    const http = TestBed.inject(HttpTestingController);
    click('Cancel order');
    return { fixture, page, click, http };
  }

  it('cancels only after the customer confirms', () => {
    const { fixture, page, click, http } = startCancel();
    http.expectNone('/api/orders/7');
    click('Yes, cancel order');
    const request = http.expectOne('/api/orders/7');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(page.querySelector('.notice')?.textContent).toBe('Order #7 · Order cancelled');
    expect(page.textContent).toContain('You have no current orders.');
  });

  it('keeps the order when the customer changes their mind', () => {
    const { page, click, http } = startCancel();
    click('Keep order');
    http.expectNone('/api/orders/7');
    expect(page.textContent).not.toContain('This cannot be undone');
  });

  it('reloads the status if preparation started before cancelling', () => {
    const { fixture, page, click, http } = startCancel();
    click('Yes, cancel order');
    http.expectOne('/api/orders/7').flush(null, { status: 409, statusText: 'Conflict' });
    http.expectOne('/api/orders').flush([{ ...order, status: 'Preparing' }]);
    fixture.detectChanges();
    expect(page.textContent).toContain('can no longer be cancelled');
    expect(page.querySelector('button')).toBeNull();
  });

  it('keeps the confirmation open so a failed cancellation can be retried', () => {
    const { fixture, page, click, http } = startCancel();
    click('Yes, cancel order');
    http.expectOne('/api/orders/7').flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(page.querySelector('.notice')).toBeNull();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not cancel your order');
    click('Yes, cancel order');
    http.expectOne('/api/orders/7').flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(page.querySelector('.notice')?.textContent).toBe('Order #7 · Order cancelled');
  });

  it('asks the customer to sign in if the session ended before cancelling', () => {
    const { fixture, page, click, http } = startCancel();
    click('Yes, cancel order');
    http.expectOne('/api/orders/7').flush(null, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(page.querySelector('a[href="/login"]')?.textContent).toContain('Sign in');
    expect(page.querySelector('.notice')).toBeNull();
  });
});