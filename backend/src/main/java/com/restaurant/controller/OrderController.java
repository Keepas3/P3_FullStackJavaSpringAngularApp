package com.restaurant.controller;

import java.security.Principal;
import java.util.List;
import com.restaurant.dto.OrderRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;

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

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse place(@Valid @RequestBody OrderRequest request, Principal principal) {
        return OrderResponse.from(orderService.placeOrder(Long.valueOf(principal.getName()), request));
    }

    @PutMapping("/{orderId}")
    public OrderResponse edit(@PathVariable Long orderId, @Valid @RequestBody OrderRequest request,
                              Principal principal) {
        return OrderResponse.from(orderService.editOrder(Long.valueOf(principal.getName()), orderId, request));
    }

    @DeleteMapping("/{orderId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long orderId, Principal principal) {
        orderService.cancelOrder(Long.valueOf(principal.getName()), orderId);
    }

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