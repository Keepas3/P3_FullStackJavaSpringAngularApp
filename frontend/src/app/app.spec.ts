import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  it('shows the home page through the router', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Order ahead for pickup');
  });

  it('updates one cart confirmation and hides it when leaving the page', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/');
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    const add = page.querySelector<HTMLButtonElement>('article button')!;
    const status = page.querySelector('[role="status"]')!;
    add.click();
    await fixture.whenStable();
    expect(status.textContent).toContain('Added to cart');
    expect(status.textContent).toContain(page.querySelector('article h3')!.textContent);
    expect(status.textContent).toContain('Qty 1');

    add.click();
    await fixture.whenStable();
    expect(status.textContent).toContain('Qty 2');
    expect(status.children.length).toBe(1);

    await router.navigateByUrl('/cart');
    await fixture.whenStable();
    expect(status.children.length).toBe(0);
  });
});
