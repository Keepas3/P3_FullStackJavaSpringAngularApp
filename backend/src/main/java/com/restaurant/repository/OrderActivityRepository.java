package com.restaurant.repository;

import com.restaurant.event.OrderEvent;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;

@Repository
public class OrderActivityRepository {
    private final JdbcTemplate jdbc;

    public OrderActivityRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void record(OrderEvent event) {
        // Kafka may deliver the same event again after a restart.
        jdbc.update("""
                INSERT INTO order_activity (event_id, order_id, event_type, occurred_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT (event_id) DO NOTHING
                """, event.eventId(), event.orderId(), event.type().name(), Timestamp.from(event.occurredAt()));
    }

    public List<OrderEvent> forOrder(Long orderId) {
        return jdbc.query("""
                SELECT event_id, order_id, event_type, occurred_at
                FROM order_activity
                WHERE order_id = ?
                ORDER BY occurred_at DESC, event_id
                """, (row, index) -> new OrderEvent(
                row.getObject("event_id", UUID.class),
                row.getLong("order_id"),
                OrderEvent.Type.valueOf(row.getString("event_type")),
                row.getTimestamp("occurred_at").toInstant()), orderId);
    }
}
