package com.restaurant.service;

import com.restaurant.model.MenuItem;
import com.restaurant.model.Order;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final MenuItemRepository menuItemRepository;

    public OrderService(OrderRepository orderRepository, MenuItemRepository menuItemRepository) {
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
    public Order cancelOrder(Long userId, Long orderId) {
        Order order = getOrder(userId, orderId);
        if (!"Pending".equals(order.getStatus())) {
            throw new IllegalStateException("Only pending orders can be cancelled");
        }
        order.setStatus("Cancelled");
        return orderRepository.save(order);
    }
}
