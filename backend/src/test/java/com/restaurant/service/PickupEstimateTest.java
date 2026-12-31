package com.restaurant.service;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PickupEstimateTest {
    @ParameterizedTest
    @CsvSource({"1,20", "3,20", "4,22", "10,34", "23,60", "99,60"})
    void estimateGrowsWithItemCountUpToTheCap(int items, int minutes) {
        assertEquals(Duration.ofMinutes(minutes), PickupEstimate.forQuantities(List.of(items)));
    }

    // Minutes after the order was placed: current estimate, new prep time, edit time, result.
    @ParameterizedTest
    @CsvSource({
            "true, 20, 34, 5, 34",   // large addition: order time plus prep time
            "true, 20, 22, 15, 35",  // late addition: 20 minutes from the edit
            "false, 34, 20, 5, 20",  // removal: time moves earlier
            "false, 34, 20, 30, 30", // late removal: never before the edit
            "false, 20, 20, 30, 20"  // already past: left alone
    })
    void editedOrdersFollowThePickupRules(boolean added, int current, int prep, int edit, int expected) {
        Instant placed = Instant.parse("2026-12-31T12:00:00Z");
        assertEquals(placed.plusSeconds(expected * 60L), PickupEstimate.afterEdit(placed,
                placed.plusSeconds(current * 60L), Duration.ofMinutes(prep), added,
                placed.plusSeconds(edit * 60L)));
    }
}
