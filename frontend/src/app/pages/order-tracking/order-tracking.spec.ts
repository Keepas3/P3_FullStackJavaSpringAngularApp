import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { OrderTracking } from './order-tracking';

describe('OrderTracking', () => {
    const order = {
        orderId: 7, status: 'Pending', totalPrice: 3.50,
        orderDate: '2026-12-30T14:00:00Z', estimatedPickupTime: '2026-12-30T14:20:00Z',
        items: [{ itemId: 4, name: 'Fries', quantity: 1, unitPrice: 3.50 }],
    }; 
    let link: BehaviorSubject<ParamMap>; 

    beforeEach(() => vi.useFakeTimers()); 
    afterEach(() => vi.useRealTimers()); 


    function open(token: string) {
        link = new BehaviorSubject(convertToParamMap({ token }));
        TestBed.configureTestingModule({ providers: [
            provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
            { provide: ActivatedRoute, useValue: { paramMap: link } },
        ] });
        const fixture = TestBed.createComponent(OrderTracking);
        const http = TestBed.inject(HttpTestingController);
        const page: HTMLElement = fixture.nativeElement;

        // Runs the timer that sends the request, then returns that request
        const request = (value: string, wait = 0) => {
            vi.advanceTimersByTime(wait);
            return http.expectOne(`/api/orders/track/${value}`);
        };

        const reply = (value: string, status = 200, wait = 0) => {
            const pending = request(value, wait);
            if (status === 200) pending.flush(order);
            else pending.flush(null, { status, statusText: 'Test response' });
            fixture.detectChanges();
            if (status === 200 && wait === 0) {
                vi.advanceTimersByTime(0);
                http.expectOne(`/api/orders/track/${value}/activity`).flush([]);
                fixture.detectChanges();
            }
        };
        const click = (text: string) => {
            const button = Array.from(page.querySelectorAll('button')).find(b => b.textContent.trim() === text);
            expect(button).toBeDefined();
            button!.click();
            fixture.detectChanges();
        };
        return { fixture, http, page, reply, click };
    }

    it('requires confirmation and keeps the order when the guest backs out', () => {
        const { reply, click, http, page } = open('private');
        reply('private');
        click('Cancel order');
        click('Keep order');
        expect(page.textContent).toContain('Order received');
        http.verify();
    });

    it('cancels once and ignores stale status checks', () => {
        const { reply, click, http, page, fixture } = open('private');
        reply('private');
        click('Cancel order');
        vi.advanceTimersByTime(30_000);
        http.expectOne('/api/orders/track/private/activity').flush([]);
        const stale = http.expectOne({ method: 'GET', url: '/api/orders/track/private' });
        click('Yes, cancel order');
        expect(stale.cancelled).toBe(true);
        const cancellation = http.expectOne({ method: 'DELETE', url: '/api/orders/track/private' });
        expect(page.querySelector('button')?.disabled).toBe(true);
        vi.advanceTimersByTime(30_000);
        http.expectOne('/api/orders/track/private/activity').flush([]);
        cancellation.flush(null, { status: 204, statusText: 'No Content' });
        fixture.detectChanges();
        expect(page.textContent).toContain('This order was cancelled');
        expect(page.querySelector('.notice')?.textContent).toBe('Order #7 · Order cancelled');
        expect(page.textContent).not.toContain('Pay at the counter');
        expect(page.querySelector('button')).toBeNull();
        http.verify();
    });

    it('refreshes the status if preparation started while confirming', () => {
        const { reply, click, http, page, fixture } = open('private');
        reply('private');
        click('Cancel order');
        click('Yes, cancel order');
        http.expectOne('/api/orders/track/private').flush(null, { status: 409, statusText: 'Conflict' });
        http.expectOne('/api/orders/track/private').flush({ ...order, status: 'Preparing' });
        fixture.detectChanges();
        expect(page.textContent).toContain('no longer pending');
        expect(page.querySelector('button')).toBeNull();
        http.verify();
    });

    it('allows retry after a temporary failure', () => {
        const { reply, click, http, page, fixture } = open('private');
        reply('private');
        click('Cancel order');
        click('Yes, cancel order');
        http.expectOne('/api/orders/track/private').flush(null, { status: 503, statusText: 'Unavailable' });
        fixture.detectChanges();
        expect(page.textContent).toContain('Please try again');
        expect(page.querySelector('button')?.disabled).toBe(false);
        http.verify();
    });

    it('uses the existing account endpoint for a signed-in tracking page', () => {
        const { click, http, fixture, page } = open('private');
        link.next(convertToParamMap({ orderId: '7' }));
        vi.advanceTimersByTime(0);
        http.expectOne({ method: 'GET', url: '/api/orders/7' }).flush(order);
        fixture.detectChanges();
        vi.advanceTimersByTime(0);
        http.expectOne('/api/orders/7/activity').flush([]);
        fixture.detectChanges();
        click('Cancel order');
        click('Yes, cancel order');
        http.expectOne({ method: 'DELETE', url: '/api/orders/7' }).flush(null);
        fixture.detectChanges();
        expect(page.textContent).toContain('This order was cancelled');
        expect(page.querySelector('.notice')?.textContent).toBe('Order #7 · Order cancelled');
        http.verify();
    });

    function expectNoOrderData(page: HTMLElement) {
        expect(page.textContent).not.toContain('Order #7');
        expect(page.textContent).not.toContain('Fries');
        expect(page.textContent).not.toContain('$3.50');
    }

    it('asks only for the token in the link and shows that order', () => {
        const { http, page, reply } = open('good-token');
        reply('good-token');
        expect(page.querySelector('h1')?.textContent).toContain('Order #7');
        expect(page.textContent).toContain('Fries');
        http.verify();
    });

    it.each([400, 404])('explains an invalid link and shows no order data (HTTP %i)', status => {
        const { page, reply } = open('bad-token');
        reply('bad-token', status);
        expect(page.querySelector('h1')?.textContent).toContain('This tracking link is not valid');
        expect(page.textContent).not.toContain('Loading your order');
        expectNoOrderData(page);
    });

    it('removes the previous order when the link changes to an invalid one', () => {
        const { fixture, page, reply } = open('good-token');
        reply('good-token');

        link.next(convertToParamMap({ token: 'bad-token' }));
        fixture.detectChanges();
        expectNoOrderData(page);

        reply('bad-token', 404);
        expect(page.textContent).toContain('This tracking link is not valid');
        expectNoOrderData(page);
    });

    it('removes the order if the link stops working during a refresh', () => {
        const { page, reply } = open('good-token');
        reply('good-token');
        reply('good-token', 404, 30_000);
        expect(page.textContent).toContain('This tracking link is not valid');
        expectNoOrderData(page);
    });


    it('keeps the last order visible during a temporary refresh error', () => {
        const { page, reply } = open('good-token');
        reply('good-token');
        reply('good-token', 503, 30_000);
        expect(page.textContent).toContain('Order #7');
        expect(page.querySelectorAll('[role="alert"]')).toHaveLength(1);
        expect(page.textContent).toContain('could not refresh the status');
        reply('good-token', 200, 30_000);
        expect(page.querySelector('[role="alert"]')).toBeNull();
    });

    it('reports a server problem and recovers on the next refresh', () => {
        const { page, reply } = open('good-token');
        reply('good-token', 503);
        expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not load your order');
        reply('good-token', 200, 30_000);
        expect(page.textContent).toContain('Order #7');
    });


})