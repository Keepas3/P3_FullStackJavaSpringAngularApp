package com.restaurant.service;

import com.restaurant.model.Order;
import com.restaurant.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OrderService {
    private final OrderRepository orderRepository;

    public OrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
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
