package com.restaurant;

import com.restaurant.service.CustomerEmail;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@SpringBootTest
class CancellationEmailTest {
    @Autowired TransactionTemplate transactions;
    @Autowired ApplicationEventPublisher events;
    @MockitoBean JavaMailSender mail;

    @Test
    void sendsOneReceiptOnlyAfterCommit() {
        var cancellation = new CustomerEmail.Cancelled("guest@example.com", 42L);
        transactions.executeWithoutResult(tx -> {
            events.publishEvent(cancellation);
            tx.setRollbackOnly();
        });
        transactions.executeWithoutResult(tx -> {
            events.publishEvent(cancellation);
            verify(mail, never()).send(any(SimpleMailMessage.class));
        });

        var sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mail).send(sent.capture());
        assertThat(sent.getValue().getTo()).containsExactly(cancellation.email());
        assertThat(sent.getValue().getSubject()).isEqualTo("Order #42 cancelled");
        assertThat(sent.getValue().getText()).contains("Your order has been cancelled.", "#42");
    }
}
