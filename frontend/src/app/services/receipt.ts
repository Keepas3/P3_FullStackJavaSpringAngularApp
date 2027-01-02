import type { OrderResponse } from './order.service';

export interface Receipt {
  email: string;
  order: OrderResponse;
}

export const RECEIPT_KEY = 'restaurant.receipt';

export function validOrder(order: OrderResponse): boolean {
  return Number.isSafeInteger(order?.orderId) && order.orderId > 0 &&
    !!order.status && Number.isFinite(order.totalPrice) &&
    Number.isFinite(Date.parse(order.estimatedPickupTime)) &&
    Array.isArray(order.items) && order.items.length > 0 &&
    order.items.every(line => line?.name && line.quantity > 0 && Number.isFinite(line.unitPrice));
}

export function clearReceipt(): void {
  try {
    sessionStorage.removeItem(RECEIPT_KEY);
  } catch { /* Storage may be blocked. */ }
}

export function saveReceipt(receipt: Receipt, account: boolean): void {
  clearReceipt();
  try {
    const saved = account ? { orderId: receipt.order.orderId } : receipt;
    sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(saved));
  } catch { /* The original checkout still has the receipt in navigation info. */ }
}

export function readReceipt(orderId: number): Receipt | { orderId: number } | null {
  if (!Number.isSafeInteger(orderId) || orderId <= 0) return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(RECEIPT_KEY) ?? 'null');
    if (saved?.orderId === orderId) return { orderId };
    if (typeof saved?.email === 'string' && saved.order?.orderId === orderId && validOrder(saved.order)) {
      return saved;
    }
  } catch {
    clearReceipt();
  }
  return null;
}
