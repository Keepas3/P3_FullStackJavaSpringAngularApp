package com.restaurant.service;

import java.math.BigDecimal;
import java.time.Instant;

// this is published after guest order is saved, it carries the raw token for the email
public record GuestOrderPlaced(
    String email, 
    Long orderId, 
    BigDecimal total, 
    Instant estimatedPickupTime, 
    String trackingToken
) {
}