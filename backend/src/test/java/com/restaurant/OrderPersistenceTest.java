package com.restaurant;

import com.restaurant.model.MenuItem;
import com.restaurant.model.Order;
import com.restaurant.model.OrderItem;
import com.restaurant.model.User;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.repository.OrderItemRepository;
import com.restaurant.repository.OrderRepository;
import com.restaurant.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

@SpringBootTest
class OrderPersistenceTest {
    @Autowired private UserRepository users;
    @Autowired private MenuItemRepository menu;
    @Autowired private OrderRepository orders;
    @Autowired private OrderItemRepository items;

    private final User customer = new User();
    private final MenuItem burger = new MenuItem();
    private final Order order = new Order();
    private final OrderItem line = new OrderItem();

    @Test
    void registeredOrderKeepsItsCustomerAndItems() {
        customer.setName("Test Customer");
        customer.setEmail(UUID.randomUUID() + "@example.com");
        customer.setPasswordHash("test-hash");
        users.save(customer);

        order.setUser(customer);
        saveOrderWithBurger();

        Order saved = orders.findByOrderIdAndUser_UserId(order.getOrderId(), customer.getUserId())
                .orElseThrow();
        assertEquals(customer.getUserId(), saved.getUser().getUserId());
        assertNull(saved.getGuestEmail());
        assertOrderDetails(saved);
    }

    @Test
    void guestOrderKeepsItsEmailAndItemsWithoutAnAccount() {
        order.setGuestEmail("guest@example.com");
        order.setTrackingTokenHash(UUID.randomUUID().toString());
        saveOrderWithBurger();

        Order saved = orders.findByTrackingTokenHash(order.getTrackingTokenHash()).orElseThrow();
        assertEquals("guest@example.com", saved.getGuestEmail());
        assertNull(saved.getUser());
        assertOrderDetails(saved);
    }

    private void saveOrderWithBurger() {
        burger.setName("Test Burger");
        burger.setCategory("Burgers");
        burger.setPrice(new BigDecimal("9.99"));
        menu.save(burger);

        order.setTotalPrice(new BigDecimal("19.98"));
        order.setEstimatedPickupTime(order.getOrderDate().plusSeconds(1200));
        orders.save(order);

        line.setOrder(order);
        line.setMenuItem(burger);
        line.setQuantity(2);
        line.setUnitPrice(burger.getPrice());
        items.save(line);
    }

    private void assertOrderDetails(Order saved) {
        assertEquals(order.getOrderId(), saved.getOrderId());
        assertEquals(new BigDecimal("19.98"), saved.getTotalPrice());
        assertEquals(1, saved.getItems().size());

        OrderItem savedLine = saved.getItems().get(0);
        assertEquals(order.getOrderId(), savedLine.getOrder().getOrderId());
        assertEquals(burger.getItemId(), savedLine.getMenuItem().getItemId());
        assertEquals(2, savedLine.getQuantity());
        assertEquals(new BigDecimal("9.99"), savedLine.getUnitPrice());
    }

    // Separate repository calls commit the data, so remove only this test's rows.
    @AfterEach
    void cleanUp() {
        if (line.getOrderItemId() != null) items.deleteById(line.getOrderItemId());
        if (order.getOrderId() != null) orders.deleteById(order.getOrderId());
        if (burger.getItemId() != null) menu.deleteById(burger.getItemId());
        if (customer.getUserId() != null) users.deleteById(customer.getUserId());
    }
}
