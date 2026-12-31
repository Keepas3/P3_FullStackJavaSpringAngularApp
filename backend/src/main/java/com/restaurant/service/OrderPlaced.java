package com.restaurant.service;

import java.math.BigDecimal;
import java.time.Instant;

// Only guest orders include a private token in the tracking path.
public record OrderPlaced(
    String email,
    Long orderId,
    BigDecimal total,
    Instant estimatedPickupTime,
    String trackingPath
) {}
