package com.restaurant.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.restaurant.dto.OrderResponse;
import com.restaurant.service.GuestOrderService;

@RestController
@RequestMapping("/api/orders")
public class GuestOrderController {
    private final GuestOrderService guestOrderService;

    public GuestOrderController(GuestOrderService guestOrderService) {
        this.guestOrderService = guestOrderService;
    }

    @GetMapping("/track/{token}")
    public OrderResponse track(@PathVariable String token) {
        return guestOrderService.track(token);
    }
}