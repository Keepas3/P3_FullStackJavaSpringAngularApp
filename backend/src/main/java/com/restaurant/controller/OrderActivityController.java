package com.restaurant.controller;

import com.restaurant.event.OrderEvent;
import com.restaurant.repository.OrderActivityRepository;
import com.restaurant.service.GuestOrderService;
import com.restaurant.service.OrderService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderActivityController {
    private final OrderService orders;
    private final GuestOrderService guests;
    private final OrderActivityRepository activity;

    public OrderActivityController(OrderService orders, GuestOrderService guests, OrderActivityRepository activity) {
        this.orders = orders;
        this.guests = guests;
        this.activity = activity;
    }

    @GetMapping("/{orderId}/activity")
    public List<OrderEvent> forCustomer(@PathVariable Long orderId, Principal principal) {
        var order = orders.getOrder(Long.valueOf(principal.getName()), orderId);
        return activity.forOrder(order.getOrderId());
    }

    @GetMapping("/track/{token}/activity")
    public List<OrderEvent> forGuest(@PathVariable String token) {
        return activity.forOrder(guests.track(token).orderId());
    }
}
