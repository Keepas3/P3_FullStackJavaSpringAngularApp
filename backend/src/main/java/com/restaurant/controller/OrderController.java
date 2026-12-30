package com.restaurant.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.restaurant.dto.OrderResponse;
import com.restaurant.service.OrderService;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService; 

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // login stories the user Id as the prinicpal name, so a customer can only read their own orders
    @GetMapping("/{orderId}")
    public OrderResponse getOrder(@PathVariable Long orderId, Principal principal) {
        Long userId = Long.valueOf(principal.getName()); 
        return OrderResponse.from(orderService.getOrder(userId, orderId)); 
    }

    // Login stores the user ID as the principal name, so a customer only sees their own orders.
    @GetMapping
    public List<OrderResponse> getHistory(Principal principal) {
        Long userId = Long.valueOf(principal.getName());
        return orderService.getOrderHistory(userId).stream()
                .map(OrderResponse::from)
                .toList();
    }
}