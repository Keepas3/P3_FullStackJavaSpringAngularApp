package com.restaurant;

import com.restaurant.repository.MenuItemRepository;
import com.restaurant.service.AuthService;
import com.restaurant.service.OrderPlaced;
import com.restaurant.service.TrackingTokens;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// The test transaction rolls back, so no confirmation email is sent
@SpringBootTest
@AutoConfigureMockMvc
@RecordApplicationEvents
@Transactional
class GuestTrackingApiTest {
    @Autowired private MockMvc api;
    @Autowired private ApplicationEvents events;
    @Autowired private TrackingTokens tokens;
    @Autowired private AuthService accounts;
    @Autowired private MenuItemRepository menu;

    private OrderPlaced first;
    private OrderPlaced second;

    @BeforeEach
    void placeTwoGuestOrders() throws Exception {
        placeOrder("first@example.com", 1);
        placeOrder("second@example.com", 2);
        // The raw token is only available from the event that creates the email
        List<OrderPlaced> placed = events.stream(OrderPlaced.class).toList();
        first = placed.get(0);
        second = placed.get(1);
    }

    private void placeOrder(String email, int quantity) throws Exception {
        Long itemId = menu.findAll().get(0).getItemId();
        api.perform(post("/api/orders/guest").with(csrf()).contentType(APPLICATION_JSON).content("""
                        {"email":"%s","items":[{"itemId":%d,"quantity":%d}]}
                        """.formatted(email, itemId, quantity)))
                .andExpect(status().isCreated());
    }

    private String guestToken(OrderPlaced order) {
        String path = order.trackingPath();
        String prefix = "/track/";
        org.junit.jupiter.api.Assertions.assertTrue(path.startsWith(prefix));
        return path.substring(prefix.length());
    }

    private ResultActions track(String token) throws Exception {
        return api.perform(get("/api/orders/track/{token}", token));
    }

    private void assertNoOrderData(String token) throws Exception {
        track(token)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.orderId").doesNotExist())
                .andExpect(jsonPath("$.items").doesNotExist())
                .andExpect(jsonPath("$.totalPrice").doesNotExist());
    }

    @Test
    void eachLinkOpensOnlyItsOwnOrder() throws Exception {
        track(guestToken(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value(first.orderId()))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(1));

        track(guestToken(second))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value(second.orderId()))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(2));
    }

    @Test
    void trackingResponseHidesPrivateFields() throws Exception {
        track(guestToken(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.guestEmail").doesNotExist())
                .andExpect(jsonPath("$.trackingTokenHash").doesNotExist())
                .andExpect(jsonPath("$.user").doesNotExist());
    }

    @Test
    void invalidTokensRevealNoOrderData() throws Exception {
        String token = guestToken(first);
        String changed = (token.startsWith("A") ? "B" : "A") + token.substring(1);

        assertNoOrderData("not-a-real-token");
        assertNoOrderData(tokens.newToken());
        assertNoOrderData(changed);
        assertNoOrderData(token.substring(0, token.length() - 1));
        assertNoOrderData(token + "A");
        // The value stored in the database must not work as a link
        assertNoOrderData(tokens.hash(token));
        // Neither must a guessable order number
        assertNoOrderData(String.valueOf(first.orderId()));
    }

    @Test
    void guestOrdersCannotBeOpenedByOrderNumber() throws Exception {
        String url = "/api/orders/" + first.orderId();
        api.perform(get(url)).andExpect(status().isUnauthorized());

        Long customerId = accounts.register("Other Customer", UUID.randomUUID() + "@example.com",
                "test-password").getUserId();
        api.perform(get(url).with(user(customerId.toString()))).andExpect(status().isNotFound());
    }
}