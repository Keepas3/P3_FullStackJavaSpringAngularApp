package com.restaurant;

import com.restaurant.dto.GuestOrderRequest;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.repository.OrderActivityRepository;
import com.restaurant.service.GuestOrderService;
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
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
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
    @Autowired GuestOrderService guests;
    @Autowired MenuItemRepository menu;
    @Autowired OrderActivityRepository activity;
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
    @Transactional
    @ExtendWith(OutputCaptureExtension.class)
    void consumerStoresEachEventOnceAndLogsIt(CapturedOutput output) {
        Long item = menu.findAll().getFirst().getItemId();
        Long id = guests.placeOrder(new GuestOrderRequest(UUID.randomUUID() + "@example.com",
                List.of(new GuestOrderRequest.Item(item, 1)))).orderId();
        Instant time = Instant.parse("2026-12-30T12:00:00Z");
        var created = new OrderEvent(UUID.randomUUID(), id, OrderEvent.Type.ORDER_CREATED, time);
        var cancelled = new OrderEvent(UUID.randomUUID(), id, OrderEvent.Type.ORDER_CANCELLED, time.plusSeconds(60));

        consumer.consume(cancelled);
        consumer.consume(created);
        consumer.consume(created);

        assertThat(activity.forOrder(id)).containsExactly(cancelled, created);
        assertThat(output.getOut()).contains("Consumed ORDER_CREATED for order " + id + " (event " + created.eventId() + ")");
    }
}
