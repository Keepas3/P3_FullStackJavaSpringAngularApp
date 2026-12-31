import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { Login } from './login-register';

describe('Login and registration', () => {
  let fixture: ComponentFixture<Login>;
  let page: HTMLElement;
  const auth = { login: vi.fn(), register: vi.fn() };

  beforeEach(() => {
    auth.login.mockReset().mockReturnValue(of({}));
    auth.register.mockReset().mockReturnValue(of({}));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  function enter(name: string, value: string) {
    const input = page.querySelector<HTMLInputElement>('input[name="' + name + '"]')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    return input;
  }

  function click(selector = 'button[type="submit"]') {
    page.querySelector<HTMLButtonElement>(selector)!.click();
    fixture.detectChanges();
  }

  it('shows feedback on blur and removes it when corrected', () => {
    const email = enter('email', 'invalid');
    expect(page.querySelector('.error')).toBeNull();
    email.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(email.getAttribute('aria-describedby')).toBe('email-error');
    expect(page.querySelector('#email-error')?.textContent).toContain('valid email');
    enter('email', 'test@example.com');
    expect(email.hasAttribute('aria-describedby')).toBe(false);
    expect(page.querySelector('.error')).toBeNull();
  });

  it('blocks blank sign-in and accepts shorter existing passwords', () => {
    click();
    expect(page.querySelectorAll('[aria-invalid="true"]')).toHaveLength(2);
    expect(auth.login).not.toHaveBeenCalled();
    enter('email', 'test@example.com');
    enter('password', 'short');
    click();
    expect(auth.login).toHaveBeenCalledWith('test@example.com', 'short');
  });

  it('validates registration fields separately from sign-in', () => {
    enter('password', 'existing');
    click('.tabs button:last-child');
    enter('name', '   ');
    enter('email', 'invalid');
    enter('password', 'short');
    click();
    expect(page.querySelectorAll('.error')).toHaveLength(3);
    expect(page.querySelector('#password-error')?.textContent).toContain('8 to 72');
    expect(auth.register).not.toHaveBeenCalled();
    enter('name', 'Sam');
    enter('email', 'sam@example.com');
    enter('password', 'password');
    click();
    expect(page.querySelector('.error')).toBeNull();
    expect(auth.register).toHaveBeenCalledWith('Sam', 'sam@example.com', 'password');
    expect(auth.login).toHaveBeenCalledWith('sam@example.com', 'password');
  });

  it('shows a duplicate email beside the field until it changes', () => {
    auth.register.mockReturnValue(throwError(() => ({ status: 409 })));
    click('.tabs button:last-child');
    enter('name', 'Sam');
    enter('email', 'sam@example.com');
    enter('password', 'password');
    click();
    expect(page.querySelector('#email-error')?.textContent).toContain('already exists');
    enter('email', 'other@example.com');
    expect(page.querySelector('.error')).toBeNull();
    expect(auth.login).not.toHaveBeenCalled();
  });
});
