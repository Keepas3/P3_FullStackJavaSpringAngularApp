package com.restaurant.event;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class OrderEventConsumer {
    private static final Logger log = LoggerFactory.getLogger(OrderEventConsumer.class);

    @KafkaListener(topics = "${app.kafka.order-topic}", groupId = "order-activity",
            properties = "auto.offset.reset=earliest")
    public void consume(OrderEvent event) {
        log.info("Consumed {} for order {} (event {})", event.type(), event.orderId(), event.eventId());
    }
}
