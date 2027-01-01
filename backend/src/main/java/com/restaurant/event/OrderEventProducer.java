package com.restaurant.event;

import java.time.Duration;
import org.apache.kafka.common.errors.RetriableException;
import org.springframework.core.retry.RetryException;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class OrderEventProducer {
    private static final Logger log = LoggerFactory.getLogger(OrderEventProducer.class);
    private final KafkaTemplate<String, OrderEvent> kafka;
    private final String topic;
    private final RetryTemplate retries = new RetryTemplate(RetryPolicy.builder()
            .includes(RetriableException.class)
            .maxRetries(2)
            .delay(Duration.ofMillis(500))
            .build());

    public OrderEventProducer(KafkaTemplate<String, OrderEvent> kafka,
                              @Value("${app.kafka.order-topic}") String topic) {
        this.kafka = kafka;
        this.topic = topic;
    }

    @Async("orderEventExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderEvent event) {
        // Only the background worker waits for Kafka. Every attempt uses the same event ID.
        try {
            retries.execute(() -> kafka.send(topic, event.orderId().toString(), event).get());
            log.info("Published {} for order {} (event {})", event.type(), event.orderId(), event.eventId());
        } catch (RetryException failure) {
            log.error("Failed to publish {} for order {} (event {}) after {} retries. Order remains saved.",
                    event.type(), event.orderId(), event.eventId(), failure.getRetryCount(), failure.getCause());
        }
    }
}
