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
public class GuestConfirmationEmail  {
    private static final Logger log = LoggerFactory.getLogger(GuestConfirmationEmail.class);

    private final JavaMailSender mailSender; 
    private  final String from; 
    private  final String frontendUrl; 
    private final DateTimeFormatter pickupFormat; 

    public GuestConfirmationEmail(JavaMailSender mailSender,
                                    @Value("${app.mail.from}") String from, 
                                     @Value("${app.frontend-url}") String frontendUrl,
                                     @Value("${app.time-zone}") String timeZone) {

        this.mailSender = mailSender; 
        this.from = from; 
        this.frontendUrl = frontendUrl; 
        this.pickupFormat = DateTimeFormatter.ofPattern("MMM d 'at' h:mm a", Locale.US ).withZone(ZoneId.of(timeZone));
    }

    // This runs only after the order is committed, and also a mail problem never undoes the order
    @TransactionalEventListener
    public void send(GuestOrderPlaced order) {
        SimpleMailMessage message = new SimpleMailMessage(); 
        message.setFrom(from);
        message.setTo(order.email());
        message.setSubject("Order #" + order.orderId() + " confirmed");
        message.setText("""
            Your order is confirmed. 

            Order number: #%d
            Total: $%.2f (pay at the counter)
            Estimated pickup: %s

            Track your order (keep this link private): 
            %s/track/%s
            """.formatted(order.orderId(), order.total(), pickupFormat.format(order.estimatedPickupTime()), frontendUrl, order.trackingToken()));
        
        try {
            mailSender.send(message);
        }
        catch (MailException e) {
            // the expection text can contain the message, so only its type is logged
            log.error("Could not send confirmation for order {} ({})", order.orderId(), e.getClass().getSimpleName());
        }
    }
}
