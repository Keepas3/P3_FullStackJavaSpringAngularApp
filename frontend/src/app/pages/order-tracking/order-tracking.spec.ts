import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { OrderTracking } from './order-tracking';

describe('OrderTracking with a guest link', () => {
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
        };
        return { fixture, http, page, reply };
    }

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