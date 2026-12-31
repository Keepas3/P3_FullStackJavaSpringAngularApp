package com.restaurant;

import com.restaurant.dto.GuestOrderRequest.Item;
import com.restaurant.dto.OrderRequest;
import com.restaurant.model.User;
import com.restaurant.event.OrderEvent;
import com.restaurant.repository.OrderActivityRepository;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.service.AuthService;
import com.restaurant.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthorizationTest {
    @Autowired private MockMvc api;
    @Autowired private AuthService accounts;
    @Autowired private OrderService orders;
    @Autowired private MenuItemRepository menu;

    private User owner;
    private User other;

    @BeforeEach
    void setUp() {
        owner = accounts.register("Order Owner", UUID.randomUUID() + "@example.com", "test-password");
        other = accounts.register("Other Customer", UUID.randomUUID() + "@example.com", "test-password");
    }

    @Test
    void accountReadsAndUpdatesUseTheSignedInCustomer() throws Exception {
        var customer = user(other.getUserId().toString());
        api.perform(get("/api/account").with(customer).param("userId", owner.getUserId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(other.getEmail()));

        api.perform(put("/api/account").with(customer).with(csrf())
                        .param("userId", owner.getUserId().toString())
                        .contentType(APPLICATION_JSON).content("""
                                {"name":"Updated Customer","email":"%s"}
                                """.formatted(other.getEmail())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated Customer"));

        api.perform(get("/api/account").with(user(owner.getUserId().toString())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Order Owner"))
                .andExpect(jsonPath("$.email").value(owner.getEmail()));
    }

    @Test
    void signedOutCustomersCannotUpdateAccounts() throws Exception {
        api.perform(put("/api/account").with(csrf()).contentType(APPLICATION_JSON).content("""
                        {"name":"Updated Customer","email":"%s"}
                        """.formatted(owner.getEmail())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void onlyTheOwnerCanReadOrderActivity(@Autowired OrderActivityRepository activity) throws Exception {
        var cart = new OrderRequest(List.of(new Item(menu.findAll().getFirst().getItemId(), 1)));
        Long id = orders.placeOrder(owner.getUserId(), cart).getOrderId();
        String url = "/api/orders/" + id + "/activity";
        var customer = user(owner.getUserId().toString());
        api.perform(get(url).with(customer)).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());

        var event = OrderEvent.create(id, OrderEvent.Type.ORDER_UPDATED);
        activity.record(event);
        api.perform(get(url)).andExpect(status().isUnauthorized());
        api.perform(get(url).with(user(other.getUserId().toString())).param("userId", owner.getUserId().toString()))
                .andExpect(status().isNotFound());
        api.perform(get(url).with(customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].eventId").value(event.eventId().toString()))
                .andExpect(jsonPath("$[0].type").value("ORDER_UPDATED"))
                .andExpect(jsonPath("$[0].occurredAt").exists());
    }

    @Test
    void anotherCustomerCannotSeeEditOrCancelAnOrder() throws Exception {
        Long itemId = menu.findAll().get(0).getItemId();
        var cart = new OrderRequest(List.of(new Item(itemId, 1)));
        var order = orders.placeOrder(owner.getUserId(), cart);
        String url = "/api/orders/" + order.getOrderId();
        var customer = user(other.getUserId().toString());

        api.perform(get("/api/orders").with(customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
        api.perform(get(url).with(customer)).andExpect(status().isNotFound());
        api.perform(put(url).with(customer).with(csrf()).contentType(APPLICATION_JSON).content("""
                        {"items":[{"itemId":%d,"quantity":2}]}
                        """.formatted(itemId)))
                .andExpect(status().isNotFound());
        api.perform(delete(url).with(customer).with(csrf())).andExpect(status().isNotFound());

        api.perform(get(url).with(user(owner.getUserId().toString())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Pending"))
                .andExpect(jsonPath("$.items[0].quantity").value(1));
    }
}
