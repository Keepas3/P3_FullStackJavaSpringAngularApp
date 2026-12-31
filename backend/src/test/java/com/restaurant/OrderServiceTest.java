package com.restaurant;

import com.restaurant.dto.GuestOrderRequest.Item;
import com.restaurant.dto.OrderRequest;
import com.restaurant.dto.GuestOrderRequest;
import com.restaurant.event.OrderEvent;
import com.restaurant.service.CustomerEmail;
import com.restaurant.service.GuestOrderService;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import com.restaurant.model.MenuItem;
import com.restaurant.model.Order;
import com.restaurant.model.User;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.repository.UserRepository;
import com.restaurant.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@RecordApplicationEvents
@Transactional
class OrderServiceTest {
    @Autowired private OrderService orders;
    @Autowired private UserRepository users;
    @Autowired private MenuItemRepository menu;

    @Autowired private ApplicationEvents events;
    @Autowired private GuestOrderService guests;

    @Test
    void eachSuccessfulOrderChangeRaisesOneEvent() {
        var guest = guests.placeOrder(new GuestOrderRequest("visitor@example.com", request(1).items()));
        Long id = orders.placeOrder(customerId, request(1)).getOrderId();
        orders.editOrder(customerId, id, request(2));
        orders.cancelOrder(customerId, id);
        assertThrows(IllegalStateException.class, () -> orders.cancelOrder(customerId, id));

        String email = users.findById(customerId).orElseThrow().getEmail();
        assertEquals(List.of(new CustomerEmail.Cancelled(email, id)),
                events.stream(CustomerEmail.Cancelled.class).toList());
        assertEquals(List.of(guest.orderId(), id, id, id),
                events.stream(OrderEvent.class).map(OrderEvent::orderId).toList());
        assertEquals(List.of(OrderEvent.Type.ORDER_CREATED, OrderEvent.Type.ORDER_CREATED,
                        OrderEvent.Type.ORDER_UPDATED, OrderEvent.Type.ORDER_CANCELLED),
                events.stream(OrderEvent.class).map(OrderEvent::type).toList());
    }

    private Long customerId;
    private Long itemId;

    @BeforeEach
    void setUp() {
        User customer = new User();
        customer.setName("Test Customer");
        customer.setEmail(UUID.randomUUID() + "@example.com");
        customer.setPasswordHash("test-hash");
        customerId = users.save(customer).getUserId();

        MenuItem fries = new MenuItem();
        fries.setName("Fries");
        fries.setCategory("Sides");
        fries.setPrice(new BigDecimal("3.50"));
        itemId = menu.save(fries).getItemId();
    }

    private OrderRequest request(int quantity) {
        return new OrderRequest(List.of(new Item(itemId, quantity)));
    }

    @Test
    void combinesRepeatedItemsInOnePendingOrder() {
        OrderRequest cart = new OrderRequest(List.of(new Item(itemId, 1), new Item(itemId, 2)));
        Order order = orders.placeOrder(customerId, cart);

        assertEquals(customerId, order.getUser().getUserId());
        assertEquals("Pending", order.getStatus());
        assertEquals(1, order.getItems().size());
        assertEquals(3, order.getItems().get(0).getQuantity());
        assertEquals(new BigDecimal("10.50"), order.getTotalPrice());
    }

    @Test
    void rejectsRepeatedItemsThatExceedTheQuantityLimit() {
        OrderRequest cart = new OrderRequest(List.of(new Item(itemId, 99), new Item(itemId, 1)));
        assertThrows(IllegalArgumentException.class, () -> orders.placeOrder(customerId, cart));
    }

    @Test
    void editingReplacesTheQuantityAndRecalculatesTheTotal() {
        Long id = orders.placeOrder(customerId, request(1)).getOrderId();
        Order updated = orders.editOrder(customerId, id, request(2));

        assertEquals(id, updated.getOrderId());
        assertEquals(1, updated.getItems().size());
        assertEquals(2, updated.getItems().get(0).getQuantity());
        assertEquals(new BigDecimal("7.00"), updated.getTotalPrice());
    }

    @Test
    void pickupTimeFollowsTheItemCountForNewAndEditedOrders() {
        Order order = orders.placeOrder(customerId, request(8));
        assertEquals(order.getOrderDate().plusSeconds(30 * 60), order.getEstimatedPickupTime());
        var guest = guests.placeOrder(new GuestOrderRequest("visitor@example.com", request(8).items()));
        assertEquals(guest.orderDate().plusSeconds(30 * 60), guest.estimatedPickupTime());

        order.setOrderDate(order.getOrderDate().minusSeconds(60 * 60));
        var before = java.time.Instant.now();
        Order updated = orders.editOrder(customerId, order.getOrderId(), request(9));
        assertFalse(updated.getEstimatedPickupTime().isBefore(before.plusSeconds(20 * 60)));
    }

    @Test
    void cancelledOrdersStayInCustomerHistory() {
        Long id = orders.placeOrder(customerId, request(1)).getOrderId();
        orders.cancelOrder(customerId, id);

        List<Order> history = orders.getOrderHistory(customerId);
        assertEquals(1, history.size());
        assertEquals(id, history.get(0).getOrderId());
        assertEquals("Cancelled", history.get(0).getStatus());
    }

    @ParameterizedTest
    @ValueSource(strings = {"Preparing", "Ready for pickup", "Completed", "Cancelled"})
    void onlyPendingOrdersCanBeEditedOrCancelled(String status) {
        Order order = orders.placeOrder(customerId, request(1));
        order.setStatus(status);
        Long id = order.getOrderId();

        assertThrows(IllegalStateException.class, () -> orders.editOrder(customerId, id, request(2)));
        assertThrows(IllegalStateException.class, () -> orders.cancelOrder(customerId, id));
        assertEquals(status, order.getStatus());
    }
}