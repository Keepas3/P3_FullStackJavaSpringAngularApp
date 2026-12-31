import { DOCUMENT, inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  readonly isDark = signal(this.root.dataset['theme'] === 'dark');

  toggle(): void {
    const theme = this.isDark() ? 'light' : 'dark';
    this.root.dataset['theme'] = theme;
    this.isDark.set(theme === 'dark');
    try {
      localStorage.setItem('theme', theme);
    } catch {}
  }
}
