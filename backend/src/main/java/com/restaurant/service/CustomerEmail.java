package com.restaurant.service;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class CustomerEmail {
    private static final Logger log = LoggerFactory.getLogger(CustomerEmail.class);

    public record Registered(String email, String name) {}
    public record Cancelled(String email, Long orderId) {}

    private final JavaMailSender mailSender;
    private final String from;
    private final String frontendUrl;
    private final String appName;
    private final DateTimeFormatter pickupFormat;

    public CustomerEmail(JavaMailSender mailSender,
                         @Value("${app.mail.from}") String from,
                         @Value("${app.frontend-url}") String frontendUrl,
                         @Value("${spring.application.name}") String appName,
                         @Value("${app.time-zone}") String timeZone) {
        this.mailSender = mailSender;
        this.from = from;
        this.frontendUrl = frontendUrl;
        this.appName = appName;
        this.pickupFormat = DateTimeFormatter.ofPattern("MMM d 'at' h:mm a", Locale.US)
                .withZone(ZoneId.of(timeZone));
    }

    // Only email customers after their account or order has been saved.
    @TransactionalEventListener
    public void welcome(Registered customer) {
        send(customer.email(), "Welcome to " + appName + "!", """
                Hi %s,

                Welcome to %s! Your account is ready.
                Sign in to order ahead, track pickup and see your past orders.

                Browse the menu: %s/menu
                """.formatted(customer.name(), appName, frontendUrl));
    }

    @TransactionalEventListener
    public void confirm(OrderPlaced order) {
        send(order.email(), "Order #" + order.orderId() + " confirmed", String.format(Locale.US, """
                Your order is confirmed.

                Order number: #%d
                Total: $%.2f (pay at the counter)
                Estimated pickup: %s

                Track your order or cancel while pending (keep this link private):
                %s%s
                """, order.orderId(), order.total(),
                        pickupFormat.format(order.estimatedPickupTime()), frontendUrl, order.trackingPath()));
    }

    @TransactionalEventListener
    public void confirmCancellation(Cancelled order) {
        send(order.email(), "Order #" + order.orderId() + " cancelled", """
                Your order has been cancelled.

                Order number: #%d
                No pickup or payment is needed.

                Thank you,
                %s
                """.formatted(order.orderId(), appName));
    }

    private void send(String email, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email);
        message.setSubject(subject);
        message.setText(body);
        try {
            mailSender.send(message);
        } catch (MailException e) {
            log.error("Could not send customer email ({})", e.getClass().getSimpleName());
        }
    }
}
