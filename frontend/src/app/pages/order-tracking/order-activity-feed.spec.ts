import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { OrderActivityFeed } from './order-activity-feed';

describe('OrderActivityFeed', () => {
  const placed = { eventId: 'a', orderId: 7, type: 'ORDER_CREATED', occurredAt: '2026-12-30T14:00:00Z' };
  const updated = { ...placed, eventId: 'b', type: 'ORDER_UPDATED', occurredAt: '2026-12-30T14:02:00Z' };

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.useRealTimers();
  });

  function open(token: string | null = null) {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(OrderActivityFeed);
    fixture.componentRef.setInput('orderId', 7);
    fixture.componentRef.setInput('token', token);
    fixture.componentRef.setInput('cancelled', false);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    const request = (ms = 0, url = '/api/orders/7/activity') => {
      vi.advanceTimersByTime(ms);
      return http.expectOne({ method: 'GET', url });
    };
    return { fixture, page, http, request };
  }

  it('loads history quietly, then announces a new event only once', () => {
    const { fixture, page, request } = open();
    request().flush([placed]);
    fixture.detectChanges();
    expect(page.textContent).toContain('Order placed');
    expect(page.querySelector('.notice')).toBeNull();
    request(30_000).flush([updated, placed]);
    fixture.detectChanges();
    expect(page.querySelector('li')?.textContent).toContain('Order updated');
    expect(page.querySelector('time')?.dateTime).toBe(updated.occurredAt);
    expect(page.querySelector('.notice')?.textContent).toContain('Order #7 · Order updated');
    vi.advanceTimersByTime(4000);
    fixture.detectChanges();
    expect(page.querySelector('.notice')).toBeNull();
    request(26_000).flush([updated, placed]);
    fixture.detectChanges();
    expect(page.querySelector('.notice')).toBeNull();
  });

  it('checks for the saved guest cancellation and stops polling once it arrives', () => {
    const { request, fixture, page } = open('private');
    const url = '/api/orders/track/private/activity';
    request(0, url).flush([placed]);
    fixture.componentRef.setInput('cancelled', true);
    fixture.detectChanges();
    expect(page.querySelector('.notice')?.textContent).toContain('Order cancelled');
    request(1200, url).flush([{ ...updated, type: 'ORDER_CANCELLED' }, placed]);
    fixture.detectChanges();
    expect(page.querySelector('.notice')?.textContent).toContain('Order cancelled');
    vi.advanceTimersByTime(2800);
    fixture.detectChanges();
    expect(page.querySelector('.notice')).toBeNull();
    vi.advanceTimersByTime(60_000);
  });

  it('handles empty history and recovers after an outage', () => {
    const { request, fixture, page } = open();
    request().flush([]);
    fixture.detectChanges();
    expect(page.textContent).toContain('No activity yet');
    request(30_000).flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(page.textContent).toContain('temporarily unavailable');
    request(30_000).flush([placed]);
    fixture.detectChanges();
    expect(page.textContent).toContain('Order placed');
    expect(page.textContent).not.toContain('unavailable');
  });

  it('clears history when the link changes or access is lost', () => {
    const { request, fixture, page } = open('first');
    request(0, '/api/orders/track/first/activity').flush([placed]);
    fixture.detectChanges();
    fixture.componentRef.setInput('token', 'second');
    fixture.detectChanges();
    expect(page.textContent).not.toContain('Order placed');
    const url = '/api/orders/track/second/activity';
    request(0, url).flush([updated]);
    fixture.detectChanges();
    expect(page.querySelector('.notice')).toBeNull();
    request(30_000, url).flush(null, { status: 404, statusText: 'Not found' });
    fixture.detectChanges();
    expect(page.textContent).not.toContain('Order updated');
  });
});
