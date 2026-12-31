package com.restaurant;

import com.restaurant.event.OrderEvent;
import com.restaurant.event.OrderEventConsumer;
import com.restaurant.event.OrderEventProducer;
import com.restaurant.repository.OrderActivityRepository;
import org.apache.kafka.common.errors.SerializationException;
import org.apache.kafka.common.errors.TimeoutException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.TransientDataAccessResourceException;
import org.springframework.kafka.core.KafkaTemplate;

import java.util.concurrent.CompletableFuture;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class KafkaFailureTest {
    @Mock KafkaTemplate<String, OrderEvent> kafka;
    @Mock OrderActivityRepository activity;
    private final OrderEvent event = OrderEvent.create(42L, OrderEvent.Type.ORDER_CREATED);

    @Test
    void retriesTheSameEventAfterAnAsyncTimeout(CapturedOutput output) {
        when(kafka.send("orders", "42", event))
                .thenReturn(CompletableFuture.failedFuture(new TimeoutException("broker busy")))
                .thenReturn(CompletableFuture.completedFuture(null));

        new OrderEventProducer(kafka, "orders").publish(event);

        verify(kafka, times(2)).send("orders", "42", event);
        assertThat(output.getAll()).contains("Published ORDER_CREATED for order 42");
    }

    @Test
    void stopsAfterTwoRetriesWhenKafkaStaysDown(CapturedOutput output) {
        when(kafka.send("orders", "42", event)).thenThrow(new TimeoutException("broker offline"));

        new OrderEventProducer(kafka, "orders").publish(event);

        verify(kafka, times(3)).send("orders", "42", event);
        assertThat(output.getAll()).contains("Failed to publish", event.eventId().toString(), "after 2 retries");
    }

    @Test
    void permanentSerializationFailureIsNotRetried(CapturedOutput output) {
        when(kafka.send("orders", "42", event)).thenThrow(new SerializationException("invalid event"));

        new OrderEventProducer(kafka, "orders").publish(event);

        verify(kafka).send("orders", "42", event);
        assertThat(output.getAll()).contains("Failed to publish", "after 0 retries");
    }

    @Test
    void consumerPassesStorageFailuresToKafkaForRedelivery() {
        doThrow(new TransientDataAccessResourceException("database busy")).doNothing()
                .when(activity).record(event);
        var consumer = new OrderEventConsumer(activity);

        assertThrows(TransientDataAccessResourceException.class, () -> consumer.consume(event));
        consumer.consume(event);
        verify(activity, times(2)).record(event);
    }
}
