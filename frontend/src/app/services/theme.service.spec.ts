import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  afterEach(() => {
    delete document.documentElement.dataset['theme'];
    localStorage.removeItem('theme');
  });

  it('switches between light and dark and remembers the choice', () => {
    const theme = TestBed.inject(ThemeService);

    theme.toggle();
    expect(theme.isDark()).toBe(true);
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    theme.toggle();
    expect(theme.isDark()).toBe(false);
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('starts dark when the page is already dark', () => {
    document.documentElement.dataset['theme'] = 'dark';

    expect(TestBed.inject(ThemeService).isDark()).toBe(true);
  });
});
