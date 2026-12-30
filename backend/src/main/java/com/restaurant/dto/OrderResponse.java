package com.restaurant.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.restaurant.model.Order;


public record OrderResponse(
    Long orderId, 
    Instant orderDate, 
    Instant estimatedPickupTime, 
    String status, 
    BigDecimal totalPrice, 
    List<Item> items) {
        public record Item(Long itemId, String name, int quantity, BigDecimal unitPrice) {
        }

        public static OrderResponse from(Order order) {
            List<Item> items = order.getItems().stream()
                .map(line -> new Item(line.getMenuItem().getItemId(), line.getMenuItem().getName(), line.getQuantity(), line.getUnitPrice()))
                .toList();

            return new OrderResponse(order.getOrderId(), order.getOrderDate(), order.getEstimatedPickupTime(), order.getStatus(), order.getTotalPrice(), items);
        }
}