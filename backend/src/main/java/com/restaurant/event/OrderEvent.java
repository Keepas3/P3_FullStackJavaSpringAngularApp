package com.restaurant.event;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

// Use the order ID as the Kafka key. Customer details stay in PostgreSQL.
public record OrderEvent(UUID eventId, Long orderId, Type type, Instant occurredAt) {
    public enum Type {
        ORDER_CREATED, ORDER_UPDATED, ORDER_CANCELLED
    }

    public OrderEvent {
        Objects.requireNonNull(eventId);
        Objects.requireNonNull(type);
        Objects.requireNonNull(occurredAt);
        if (orderId == null || orderId < 1) {
            throw new IllegalArgumentException("A saved order ID is required");
        }
    }

    public static OrderEvent create(Long orderId, Type type) {
        return new OrderEvent(UUID.randomUUID(), orderId, type, Instant.now());
    }
}
