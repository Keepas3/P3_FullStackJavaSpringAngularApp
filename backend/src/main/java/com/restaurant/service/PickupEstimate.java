package com.restaurant.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;

final class PickupEstimate {
    private static final int BASE_MINUTES = 20; 
    private static final int  ITEMS_IN_BASE = 3; 
    private static final int MINUTES_PER_EXTRA_ITEM = 2; 
    private static final int MAX_MINUTES = 60; 

    private PickupEstimate() {

    }

    static Duration forQuantities(Collection<Integer> quantities) {
        int items = quantities.stream().mapToInt(Integer::intValue).sum(); 
        int extra = Math.max(0, items - ITEMS_IN_BASE);
        return Duration.ofMinutes(Math.min(MAX_MINUTES, BASE_MINUTES + extra * MINUTES_PER_EXTRA_ITEM)); 
    }

    // Edits count from the order time
    // Added items always get at least the base time for now
    static Instant afterEdit(Instant orderDate, Instant current, Duration preparation, boolean itemsAdded, Instant now) {
        Instant estimate = orderDate.plus(preparation); 
        // removing items should not move a pickup time into the past
        Instant earliest = itemsAdded ? now.plus(Duration.ofMinutes(BASE_MINUTES)) : current.isBefore(now) ? current : now; 
        return  estimate.isBefore(earliest) ? earliest : estimate; 
    }
}
