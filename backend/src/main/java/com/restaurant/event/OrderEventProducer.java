package com.restaurant.event;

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

    public OrderEventProducer(KafkaTemplate<String, OrderEvent> kafka,
                              @Value("${app.kafka.order-topic}") String topic) {
        this.kafka = kafka;
        this.topic = topic;
    }

    @Async("orderEventExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderEvent event) {
        kafka.send(topic, event.orderId().toString(), event).whenComplete((result, error) -> {
            if (error != null) {
                log.warn("Failed to publish order event {}", event.eventId(), error);
            } else {
                log.info("Published {} for order {} (event {})", event.type(), event.orderId(), event.eventId());
            }
        });
    }
}
