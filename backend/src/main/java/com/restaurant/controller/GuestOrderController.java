package com.restaurant.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.restaurant.dto.GuestOrderRequest;
import com.restaurant.dto.OrderResponse;
import com.restaurant.service.GuestOrderService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/orders")
public class GuestOrderController {
    private final GuestOrderService guestOrderService;

    public GuestOrderController(GuestOrderService guestOrderService) {
        this.guestOrderService = guestOrderService;
    }

    @PostMapping("/guest")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse placeOrder(@Valid @RequestBody GuestOrderRequest request) {
        return guestOrderService.placeOrder(request);
    }

    @DeleteMapping("/track/{token}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable String token) {
        guestOrderService.cancel(token);
    }

    @GetMapping("/track/{token}")
    public OrderResponse track(@PathVariable String token) {
        return guestOrderService.track(token);
    }
}