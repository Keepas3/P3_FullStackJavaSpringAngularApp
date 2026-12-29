package com.restaurant.repository;

import com.restaurant.model.Order;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    @EntityGraph(attributePaths = {"items", "items.menuItem"})
    List<Order> findByUser_UserIdOrderByOrderDateDesc(Long userId);

    @EntityGraph(attributePaths = {"items", "items.menuItem"})
    Optional<Order> findByOrderIdAndUser_UserId(Long orderId, Long userId);

    @EntityGraph(attributePaths = {"items", "items.menuItem"})
    Optional<Order> findByTrackingTokenHash(String trackingTokenHash);
}
