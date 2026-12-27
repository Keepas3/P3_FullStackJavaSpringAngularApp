import { OrderItem } from './order-item.model';

export interface Order{
    orderId: number;
    userId: number | null;
    guestEmail: string | null;
    orderDate: string;
    totalPrice: number;
    status: string;
    estimatedPickupTime: string;
    items: OrderItem[];
}