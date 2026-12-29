package com.restaurant.service;

import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.restaurant.dto.OrderResponse;
import com.restaurant.repository.OrderRepository;

import org.springframework.transaction.annotation.Transactional;

@Service
public class GuestOrderService {

     private final OrderRepository orderRepository;
     private  final TrackingTokens trackingTokens;

     public GuestOrderService(OrderRepository orderRepository, TrackingTokens trackingTokens) {
        this.orderRepository = orderRepository; 
        this.trackingTokens = trackingTokens; 
     }

     @Transactional(readOnly = true)
     public OrderResponse track(String token) {
        return orderRepository.findByTrackingTokenHash(trackingTokens.hash(token))
                .map(OrderResponse::from)
                .orElseThrow(() -> new NoSuchElementException("Order not found"));
     }

}