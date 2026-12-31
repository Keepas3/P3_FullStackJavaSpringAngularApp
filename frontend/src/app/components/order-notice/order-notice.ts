import { Component, OnDestroy, signal } from '@angular/core';

@Component({
  selector: 'app-order-notice',
  template: `
    <div role="status" aria-atomic="true">
      @if (message()) {
        <strong class="notice">{{ message() }}</strong>
      }
    </div>
  `,
  styleUrl: './order-notice.css',
})
export class OrderNotice implements OnDestroy {
  protected readonly message = signal('');
  private hide?: ReturnType<typeof setTimeout>;

  show(orderId: number, label: string): void {
    this.clear();
    this.message.set(`Order #${orderId} · ${label}`);
    this.hide = setTimeout(() => this.clear(), 4000);
  }

  clear(): void {
    clearTimeout(this.hide);
    this.message.set('');
  }

  ngOnDestroy(): void {
    this.clear();
  }
}
