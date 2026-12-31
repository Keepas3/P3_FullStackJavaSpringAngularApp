package com.restaurant;

import com.restaurant.model.MenuItem;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.service.AuthService;
import com.restaurant.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class OrderApiTest {
    @Autowired private MockMvc api;
    @Autowired private AuthService accounts;
    @Autowired private OrderService orders;
    @Autowired private MenuItemRepository menu;

    private final String customerEmail = UUID.randomUUID() + "@example.com";
    private Long customerId;
    private MenuItem item;

    @BeforeEach
    void setUp() {
        customerId = accounts.register("Test Customer", customerEmail,
                "test-password").getUserId();
        item = menu.findAll().get(0);
    }

    private String cart(int quantity) {
        return """
                {"items":[{"itemId":%d,"quantity":%d}]}
                """.formatted(item.getItemId(), quantity);
    }

    @Test
    void customerCanCreateReadEditAndCancelAnOrder() throws Exception {
        var customer = user(customerId.toString());
        api.perform(post("/api/orders").with(customer).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(cart(1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Pending"));

        Long id = orders.getOrderHistory(customerId).get(0).getOrderId();
        String url = "/api/orders/" + id;
        api.perform(get(url).with(customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].name").value(item.getName()));

        api.perform(put(url).with(customer).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(cart(2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].quantity").value(2));

        api.perform(delete(url).with(customer).with(csrf()))
                .andExpect(status().isNoContent());
        api.perform(delete(url).with(customer).with(csrf()))
                .andExpect(status().isConflict());
    }

    @ParameterizedTest
    @ValueSource(ints = {0, -1, 100})
    void invalidQuantitiesReturnBadRequest(int quantity) throws Exception {
        api.perform(post("/api/orders").with(user(customerId.toString())).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(cart(quantity)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['items[0].quantity']").isNotEmpty());
    }

    @Test
    void guestCheckoutRequiresRegisteredCustomersToSignIn() throws Exception {
        api.perform(post("/api/orders/guest").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {"email":"%s","items":[{"itemId":%d,"quantity":1}]}
                            """.formatted(customerEmail.toUpperCase(java.util.Locale.ROOT), item.getItemId())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("You already have an account. Please sign in."));
    }

    @ParameterizedTest
    @ValueSource(strings = {"invalid", "test@gmail.comsdasdasd", "test@localhost", "a b@example.com"})
    void invalidGuestEmailReturnsBadRequest(String email) throws Exception {
        api.perform(post("/api/orders/guest").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {"email":"%s","items":[{"itemId":%d,"quantity":1}]}
                            """.formatted(email, item.getItemId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").isNotEmpty());
    }

    @Test
    void malformedJsonReturnsAReadableError() throws Exception {
        api.perform(post("/api/orders/guest").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.detail").value("Send a valid JSON request with the expected field types."));
    }

    @Test
    void nonNumericOrderIdReturnsBadRequest() throws Exception {
        api.perform(get("/api/orders/abc").with(user(customerId.toString())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("The order ID must be a whole number."));
    }

    @Test
    void orderSubmissionWithoutCsrfTokenIsForbidden() throws Exception {
        api.perform(post("/api/orders").with(user(customerId.toString()))
                        .contentType(MediaType.APPLICATION_JSON).content(cart(1)))
                .andExpect(status().isForbidden());
    }

    @Test
    void orderHistoryRequiresSignIn() throws Exception {
        api.perform(get("/api/orders")).andExpect(status().isUnauthorized());
    }

    @Test
    void missingOrderReturnsNotFound() throws Exception {
        api.perform(get("/api/orders/-1").with(user(customerId.toString())))
                .andExpect(status().isNotFound());
    }
}
