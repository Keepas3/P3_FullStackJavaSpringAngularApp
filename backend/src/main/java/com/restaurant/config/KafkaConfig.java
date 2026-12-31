package com.restaurant.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.util.backoff.FixedBackOff;

@EnableAsync
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class KafkaConfig {
    private static final Logger log = LoggerFactory.getLogger(KafkaConfig.class);

    @Bean
    DefaultErrorHandler orderEventErrorHandler() {
        // Skip a bad record after retries so later orders can still be processed.
        var handler = new DefaultErrorHandler((record, error) ->
                log.error("Skipping order activity at {}-{} offset {} after processing failed",
                        record.topic(), record.partition(), record.offset(), error),
                new FixedBackOff(500, 2));
        handler.setResetStateOnExceptionChange(false);
        handler.setRetryListeners((record, error, attempt) ->
                log.warn("Order activity attempt {} failed at {}-{} offset {}",
                        attempt, record.topic(), record.partition(), record.offset()));
        return handler;
    }

    // One worker keeps sends in sequence even if the broker is slow to respond.
    @Bean(defaultCandidate = false)
    ThreadPoolTaskExecutor orderEventExecutor() {
        var executor = new ThreadPoolTaskExecutor();
        executor.setMaxPoolSize(1);
        executor.setQueueCapacity(500);
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(5);
        return executor;
    }

    @Bean
    NewTopic orderEventsTopic(@Value("${app.kafka.order-topic}") String topic) {
        return TopicBuilder.name(topic).partitions(1).replicas(1).build();
    }
}
