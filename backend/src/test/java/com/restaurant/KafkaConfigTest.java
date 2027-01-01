package com.restaurant;

import com.restaurant.config.KafkaConfig;
import com.restaurant.event.OrderEvent;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.TransientDataAccessResourceException;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.apache.kafka.common.header.internals.RecordHeaders;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.kafka.autoconfigure.KafkaProperties;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;
import org.springframework.kafka.support.serializer.SerializationUtils;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

class KafkaConfigTest {
    @EnableConfigurationProperties(KafkaProperties.class)
    static class Settings {}

    // Load the real application properties without starting PostgreSQL or a broker.
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(Settings.class, KafkaConfig.class);

    @Test
    void manualSetupDoesNotStartKafkaWork() {
        context.run(app -> {
            assertThat(app).doesNotHaveBean(NewTopic.class);
            assertThat(app).doesNotHaveBean(DefaultErrorHandler.class);
            assertThat(app.getEnvironment().getProperty("spring.kafka.admin.auto-create")).isEqualTo("false");
            assertThat(app.getEnvironment().getProperty("spring.kafka.listener.auto-startup")).isEqualTo("false");
        });
    }

    @Test
    void dockerUsesOneTopicOnTheConfiguredBroker() {
        context.withPropertyValues("app.kafka.enabled=true", "spring.kafka.bootstrap-servers=kafka:9092")
                .run(app -> {
                    assertThat(app.getBean(KafkaProperties.class).getBootstrapServers()).containsExactly("kafka:9092");
                    NewTopic topic = app.getBean(NewTopic.class);
                    assertThat(topic.name()).isEqualTo("order-events");
                    assertThat(topic.numPartitions()).isOne();
                    assertThat(topic.replicationFactor()).isOne();
                });
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void failedRecordIsSkippedAfterTwoRedeliveries(CapturedOutput output) {
        context.withPropertyValues("app.kafka.enabled=true").run(app -> {
            var handler = app.getBean(DefaultErrorHandler.class);
            var event = OrderEvent.create(42L, OrderEvent.Type.ORDER_CREATED);
            var record = new ConsumerRecord<>("orders", 0, 17L, "42", event);
            var error = new TransientDataAccessResourceException("database offline");

            assertThat(handler.handleOne(error, record, null, null)).isFalse();
            assertThat(handler.handleOne(error, record, null, null)).isFalse();
            assertThat(handler.handleOne(error, record, null, null)).isTrue();
            assertThat(output.getAll()).contains("Skipping order activity at orders-0 offset 17");
        });
    }

    @Test
    void malformedJsonIsFlaggedForTheErrorHandler() {
        context.run(app -> {
            var settings = app.getBean(KafkaProperties.class);
            var headers = new RecordHeaders();
            try (var reader = new ErrorHandlingDeserializer<OrderEvent>()) {
                reader.configure(settings.getConsumer().getProperties(), false);
                assertThat(reader.deserialize("orders", headers, "bad json".getBytes(StandardCharsets.UTF_8))).isNull();
                assertThat(headers.lastHeader(SerializationUtils.VALUE_DESERIALIZER_EXCEPTION_HEADER)).isNotNull();
            }
        });
    }

    @ParameterizedTest
    @EnumSource(OrderEvent.Type.class)
    void eachActionUsesTheSameJsonFormat(OrderEvent.Type action) {
        context.run(app -> {
            KafkaProperties settings = app.getBean(KafkaProperties.class);
            var event = new OrderEvent(UUID.randomUUID(), 42L, action, Instant.parse("2026-12-30T17:00:00Z"));
            var headers = new RecordHeaders();
            try (var writer = new JacksonJsonSerializer<OrderEvent>();
                 var reader = new ErrorHandlingDeserializer<OrderEvent>()) {
                assertThat(settings.getProducer().getValueSerializer()).isEqualTo(JacksonJsonSerializer.class);
                assertThat(settings.getConsumer().getValueDeserializer()).isEqualTo(ErrorHandlingDeserializer.class);
                writer.configure(settings.getProducer().getProperties(), false);
                reader.configure(settings.getConsumer().getProperties(), false);
                byte[] data = writer.serialize("order-events", headers, event);
                assertThat(headers.toArray()).isEmpty();
                assertThat(new String(data, StandardCharsets.UTF_8))
                        .contains(action.name(), "2026-12-30T17:00:00Z", "orderId", "eventId");
                assertThat(reader.deserialize("order-events", headers, data)).isEqualTo(event);
            }
        });
    }

    @Test
    void separateChangesHaveDifferentIdsAndRequireASavedOrder() {
        var first = OrderEvent.create(42L, OrderEvent.Type.ORDER_UPDATED);
        var second = OrderEvent.create(42L, OrderEvent.Type.ORDER_UPDATED);
        assertThat(first.eventId()).isNotEqualTo(second.eventId());
        assertThrows(IllegalArgumentException.class, () -> OrderEvent.create(null, OrderEvent.Type.ORDER_CREATED));
    }
}
