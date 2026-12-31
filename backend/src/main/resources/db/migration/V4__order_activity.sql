CREATE TABLE order_activity (
    event_id UUID PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(order_id),
    event_type VARCHAR(30) NOT NULL
        CHECK (event_type IN ('ORDER_CREATED', 'ORDER_UPDATED', 'ORDER_CANCELLED')),
    occurred_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX ix_order_activity_history ON order_activity (order_id, occurred_at DESC, event_id);
