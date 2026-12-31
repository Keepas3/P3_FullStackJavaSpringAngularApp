package com.restaurant;

import com.restaurant.event.OrderEvent;
import com.restaurant.event.OrderEventConsumer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.concurrent.CompletableFuture;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@SpringBootTest(properties = {
        "app.kafka.enabled=true", "app.kafka.order-topic=test-orders",
        "spring.kafka.admin.auto-create=false", "spring.kafka.listener.auto-startup=false"
})
class OrderEventTest {
    @Autowired TransactionTemplate transactions;
    @Autowired ApplicationEventPublisher events;
    @Autowired OrderEventConsumer consumer;
    @MockitoBean KafkaTemplate<String, OrderEvent> kafka;

    @Test
    void sendsOnlyCommittedChangesWithTheOrderNumberAsKey() {
        var cancelled = OrderEvent.create(42L, OrderEvent.Type.ORDER_CANCELLED);
        var updated = OrderEvent.create(42L, OrderEvent.Type.ORDER_UPDATED);
        when(kafka.send("test-orders", "42", updated)).thenReturn(CompletableFuture.completedFuture(null));

        transactions.executeWithoutResult(tx -> {
            events.publishEvent(cancelled);
            tx.setRollbackOnly();
        });
        transactions.executeWithoutResult(tx -> {
            events.publishEvent(updated);
            verify(kafka, never()).send(anyString(), anyString(), any(OrderEvent.class));
        });

        // Both transactions use the same single worker, so the committed send comes last.
        verify(kafka, timeout(3000)).send("test-orders", "42", updated);
        verify(kafka, times(1)).send(anyString(), anyString(), any(OrderEvent.class));
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void consumerLogsTheActionAndEventId(CapturedOutput output) {
        var event = OrderEvent.create(42L, OrderEvent.Type.ORDER_CREATED);
        consumer.consume(event);
        assertThat(output.getOut()).contains("Consumed ORDER_CREATED for order 42 (event " + event.eventId() + ")");
    }
}
