package com.restaurant.repository;

import com.restaurant.model.Order;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    // Serialize changes to the same order before checking its status.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Order> findForUpdateByOrderIdAndUser_UserId(Long orderId, Long userId);

    @EntityGraph(attributePaths = {"items", "items.menuItem"})
    List<Order> findByUser_UserIdOrderByOrderDateDesc(Long userId);

    @EntityGraph(attributePaths = {"items", "items.menuItem"})
    Optional<Order> findByOrderIdAndUser_UserId(Long orderId, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Order> findForUpdateByTrackingTokenHashAndUserIsNull(String trackingTokenHash);

    @EntityGraph(attributePaths = {"items", "items.menuItem"})
    Optional<Order> findByTrackingTokenHash(String trackingTokenHash);
}
