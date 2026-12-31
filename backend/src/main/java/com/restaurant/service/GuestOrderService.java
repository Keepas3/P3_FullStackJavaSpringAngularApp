package com.restaurant.service;

import com.restaurant.event.OrderEvent;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

import com.restaurant.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import com.restaurant.dto.GuestOrderRequest;
import com.restaurant.dto.OrderResponse;
import com.restaurant.model.MenuItem;
import com.restaurant.model.Order;
import com.restaurant.model.OrderItem;
import com.restaurant.repository.MenuItemRepository;
import com.restaurant.repository.OrderItemRepository;
import com.restaurant.repository.OrderRepository;

import org.springframework.transaction.annotation.Transactional;

@Service
public class GuestOrderService {

     private static final Duration PREPARATION_TIME = Duration.ofMinutes(20);
     private final OrderRepository orderRepository;
     private  final TrackingTokens trackingTokens;
     private final MenuItemRepository menuItemRepository;
     private final OrderItemRepository orderItemRepository; 
     private  final OrderService orderService; 
     private final ApplicationEventPublisher events;
     private final UserRepository users;

    public GuestOrderService(OrderRepository orderRepository,
                             OrderItemRepository orderItemRepository,
                             MenuItemRepository menuItemRepository,
                             OrderService orderService,
                             TrackingTokens trackingTokens,
                             ApplicationEventPublisher events, UserRepository users) {
        this.users = users;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.menuItemRepository = menuItemRepository;
        this.orderService = orderService;
        this.trackingTokens = trackingTokens;
        this.events = events;
    }


    // This is a single transaction the order and all of it's items save toghter or not at all
    @Transactional
    public OrderResponse placeOrder(GuestOrderRequest request) {
      if (users.findByEmail(request.email()).isPresent()) {
          throw new IllegalStateException("You already have an account. Please sign in.");
      }
      // the same item listed 2 times becomes one line
      Map<Long, Integer> quantities  = new LinkedHashMap<>(); 
      for (GuestOrderRequest.Item item : request.items()) {
         quantities.merge(item.itemId(), item.quantity(), Integer::sum);
      }

      String token = trackingTokens.newToken();

      Order order = new Order(); 
      order.setGuestEmail(request.email());
      order.setTrackingTokenHash(trackingTokens.hash(token));
      order.setTotalPrice(orderService.calculateTotal(quantities));
      order.setEstimatedPickupTime(order.getOrderDate().plus(PREPARATION_TIME));
      orderRepository.save(order); 


      for (MenuItem menuItem : menuItemRepository.findAllById(quantities.keySet())) {
         OrderItem line = new OrderItem(); 
         line.setOrder(order);
         line.setMenuItem(menuItem);
         line.setQuantity(quantities.get(menuItem.getItemId()));
         line.setUnitPrice(menuItem.getPrice());
         order.getItems().add(orderItemRepository.save(line));
      }

      events.publishEvent(new OrderPlaced(order.getGuestEmail(), order.getOrderId(),
              order.getTotalPrice(), order.getEstimatedPickupTime(), "/track/" + token));
      events.publishEvent(OrderEvent.create(order.getOrderId(), OrderEvent.Type.ORDER_CREATED));
      return OrderResponse.from(order);
    }

    @Transactional
    public void cancel(String token) {
        Order order = orderRepository.findForUpdateByTrackingTokenHashAndUserIsNull(trackingTokens.hash(token))
                .orElseThrow(() -> new NoSuchElementException("Order not found"));
        orderService.cancelLockedOrder(order);
    }

     @Transactional(readOnly = true)
     public OrderResponse track(String token) {
        return orderRepository.findByTrackingTokenHash(trackingTokens.hash(token))
                .map(OrderResponse::from)
                .orElseThrow(() -> new NoSuchElementException("Order not found"));
     }

}