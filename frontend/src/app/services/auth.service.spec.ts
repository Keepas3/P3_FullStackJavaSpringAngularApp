import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appConfig } from '../app.config';
import { AccountService } from './account.service';
import { AuthService } from './auth.service';

describe('Customer session', () => {
  const customer = { name: 'Sam', email: 'sam@example.com' };
  let http: HttpTestingController;
  let auth: AuthService;
  let accounts: AccountService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    accounts = TestBed.inject(AccountService);
  });

  afterEach(() => http.verify());

  it('shares one session lookup on refresh and keeps profile changes in sync', () => {
    accounts.getAccount().subscribe();
    accounts.getAccount().subscribe();
    const request = http.expectOne('/api/account');
    expect(request.request.withCredentials).toBe(true);
    request.flush(customer);
    expect(auth.currentUser()).toEqual(customer);
    const updated = { ...customer, name: 'Samuel' };
    accounts.updateAccount(updated).subscribe();
    http.expectOne('/api/account').flush(updated);
    expect(auth.currentUser()).toEqual(updated);
  });

  it('shares login and logout between both services', () => {
    auth.login(customer.email, 'password').subscribe();
    http.expectOne('/api/menu').flush([]);
    http.expectOne('/api/login').flush(customer);
    expect(accounts.isLoggedIn()).toBe(true);
    accounts.signOut().subscribe();
    http.expectOne('/api/logout').flush(null);
    expect(auth.currentUser()).toBeNull();
  });

  it('clears expired sessions and passes the error to the page', () => {
    auth.setCustomer(customer);
    const error = vi.fn();
    TestBed.inject(HttpClient).get('/api/orders').subscribe({ error });
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(error).toHaveBeenCalledWith(expect.any(HttpErrorResponse));
    expect(accounts.isLoggedIn()).toBe(false);
  });

  it('keeps the customer signed in on a server error', () => {
    auth.setCustomer(customer);
    accounts.getAccount().subscribe({ error: vi.fn() });
    http.expectOne('/api/account').flush(null, { status: 500, statusText: 'Server error' });
    expect(accounts.isLoggedIn()).toBe(true);
  });

  it('ignores a late 401 from before login', () => {
    accounts.getAccount().subscribe({ error: vi.fn() });
    auth.setCustomer(customer);
    http.expectOne('/api/account').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.currentUser()).toEqual(customer);
  });

  it('explains a failed session check without opening private pages', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/account');
    const request = await vi.waitFor(() => http.expectOne('/api/account'));
    request.flush(null, { status: 503, statusText: 'Unavailable' });
    await navigation;
    expect(harness.routeNativeElement?.textContent).toContain('could not check your session');
    http.expectNone('/api/orders');
  });

  it('leaves outside requests alone', () => {
    auth.setCustomer(customer);
    TestBed.inject(HttpClient).get('https://example.com/api/feed').subscribe({ error: vi.fn() });
    const request = http.expectOne('https://example.com/api/feed');
    expect(request.request.withCredentials).toBe(false);
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(accounts.isLoggedIn()).toBe(true);
  });

  it.each(['/account', '/orders/42', '/orders/42/edit'])('redirects guests from %s', async path => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(path);
    const request = await vi.waitFor(() => http.expectOne('/api/account'));
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/login');
    http.expectNone('/api/orders/42');
  });

  it('returns a customer to their receipt link after sign-in', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/orders/42');
    const session = await vi.waitFor(() => http.expectOne('/api/account'));
    session.flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    const page = harness.routeNativeElement!;
    for (const input of page.querySelectorAll('input')) {
      input.value = input.type === 'email' ? customer.email : 'password';
      input.dispatchEvent(new Event('input'));
    }
    page.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    http.expectOne('/api/menu').flush([]);
    http.expectOne('/api/login').flush(customer);
    const restored = await vi.waitFor(() => http.expectOne('/api/account'));
    restored.flush(customer);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/orders/42'));
    harness.fixture.destroy();
    http.match('/api/orders/42');
  });

  it.each(['/guest-checkout', '/track/example'])('keeps %s public', async path => {
    const harness = await RouterTestingHarness.create(path);
    expect(TestBed.inject(Router).url).toBe(path);
    http.expectNone('/api/account');
    harness.fixture.destroy();
    http.match('/api/orders/track/example');
  });
});
