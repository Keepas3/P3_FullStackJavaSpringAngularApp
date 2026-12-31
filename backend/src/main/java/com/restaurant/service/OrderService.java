package com.restaurant.service;

import com.restaurant.event.OrderEvent;

import com.restaurant.dto.OrderRequest;
import com.restaurant.model.OrderItem;
import com.restaurant.repository.OrderItemRepository;
import com.restaurant.repository.UserRepository;
import java.util.LinkedHashMap;
import com.restaurant.model.MenuItem;
import com.restaurant.model.Order;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final MenuItemRepository menuItemRepository;

    private final UserRepository users;
    private final OrderItemRepository lines;

    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orderRepository, MenuItemRepository menuItemRepository,
                        UserRepository users, OrderItemRepository lines, ApplicationEventPublisher events) {
        this.events = events;
        this.users = users;
        this.lines = lines;
        this.orderRepository = orderRepository;
        this.menuItemRepository = menuItemRepository;
    }

    // Checkout supplies menu item IDs and quantities. Prices come from PostgreSQL.
    public BigDecimal calculateTotal(Map<Long, Integer> quantities) {
        if (quantities == null || quantities.isEmpty()) {
            throw new IllegalArgumentException("The cart is empty");
        }

        for (var entry : quantities.entrySet()) {
            if (entry.getKey() == null || entry.getValue() == null || entry.getValue() < 1) {
                throw new IllegalArgumentException("Each item needs an ID and a positive quantity");
            }
        }

        List<MenuItem> items = menuItemRepository.findAllById(quantities.keySet());
        if (items.size() != quantities.size()) {
            throw new NoSuchElementException("A menu item was not found");
        }

        BigDecimal total = BigDecimal.ZERO;
        for (MenuItem item : items) {
            int quantity = quantities.get(item.getItemId());
            BigDecimal subtotal = item.getPrice().multiply(BigDecimal.valueOf(quantity));
            total = total.add(subtotal);
        }
        return total;
    }

    // The caller must supply the signed-in customer's ID. Guests use separate tracking.
    public List<Order> getOrderHistory(Long userId) {
        Objects.requireNonNull(userId, "A registered user is required");
        return orderRepository.findByUser_UserIdOrderByOrderDateDesc(userId);
    }

    public Order getOrder(Long userId, Long orderId) {
        Objects.requireNonNull(userId, "A registered user is required");
        return orderRepository.findByOrderIdAndUser_UserId(orderId, userId)
                .orElseThrow(() -> new NoSuchElementException("Order not found"));
    }

    @Transactional
    public Order placeOrder(Long userId, OrderRequest request) {
        Order order = new Order();
        order.setUser(users.findById(userId).orElseThrow());
        Order saved = saveItems(order, request, Map.of());
        events.publishEvent(new OrderPlaced(saved.getUser().getEmail(), saved.getOrderId(),
                saved.getTotalPrice(), saved.getEstimatedPickupTime(), "/orders/" + saved.getOrderId()));
        events.publishEvent(OrderEvent.create(saved.getOrderId(), OrderEvent.Type.ORDER_CREATED));
        return saved;
    }

    @Transactional
    public Order editOrder(Long userId, Long orderId, OrderRequest request) {
        Order order = lockedOrder(userId, orderId);
        requirePending(order);
        // Remember the old quantities to tell whether this edit adds anything.
        Map<Long, Integer> previous = new LinkedHashMap<>();
        for (OrderItem line : order.getItems()) {
            previous.merge(line.getMenuItem().getItemId(), line.getQuantity(), Integer::sum);
        }
        lines.deleteAll(order.getItems());
        lines.flush();
        order.getItems().clear();
        saveItems(order, request, previous);
        events.publishEvent(OrderEvent.create(orderId, OrderEvent.Type.ORDER_UPDATED));
        return order;
    }

    private Order saveItems(Order order, OrderRequest request, Map<Long, Integer> previous) {
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (var item : request.items()) {
            if (quantities.merge(item.itemId(), item.quantity(), Integer::sum) > 99) {
                throw new IllegalArgumentException("Maximum quantity is 99");
            }
        }
        order.setTotalPrice(calculateTotal(quantities));
        Duration preparation = PickupEstimate.forQuantities(quantities.values());
        if (order.getOrderId() == null) {
            order.setEstimatedPickupTime(order.getOrderDate().plus(preparation));
        } else {
            boolean itemsAdded = quantities.entrySet().stream()
                    .anyMatch(entry -> entry.getValue() > previous.getOrDefault(entry.getKey(), 0));
            order.setEstimatedPickupTime(PickupEstimate.afterEdit(order.getOrderDate(),
                    order.getEstimatedPickupTime(), preparation, itemsAdded, Instant.now()));
        }
        orderRepository.save(order);
        for (MenuItem item : menuItemRepository.findAllById(quantities.keySet())) {
            OrderItem line = new OrderItem();
            line.setOrder(order);
            line.setMenuItem(item);
            line.setQuantity(quantities.get(item.getItemId()));
            line.setUnitPrice(item.getPrice());
            order.getItems().add(lines.save(line));
        }
        return order;
    }

    private Order lockedOrder(Long userId, Long orderId) {
        return orderRepository.findForUpdateByOrderIdAndUser_UserId(orderId, userId)
                .orElseThrow(() -> new NoSuchElementException("Order not found"));
    }

    private void requirePending(Order order) {
        if (!"Pending".equals(order.getStatus())) {
            throw new IllegalStateException("Only pending orders can be changed");
        }
    }

    @Transactional
    public void cancelOrder(Long userId, Long orderId) {
        cancelLockedOrder(lockedOrder(userId, orderId));
    }

    // Both checkout paths lock the matching order before checking its status.
    void cancelLockedOrder(Order order) {
        requirePending(order);
        order.setStatus("Cancelled");
        String email = order.getUser() == null ? order.getGuestEmail() : order.getUser().getEmail();
        events.publishEvent(new CustomerEmail.Cancelled(email, order.getOrderId()));
        events.publishEvent(OrderEvent.create(order.getOrderId(), OrderEvent.Type.ORDER_CANCELLED));
    }
}