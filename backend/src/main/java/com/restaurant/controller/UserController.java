package com.restaurant.controller;

import java.security.Principal;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.restaurant.dto.AccountResponse;
import com.restaurant.dto.UpdateAccountRequest;
import com.restaurant.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/account")
public class UserController {

    private final UserService userService; 

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // the user ID comes from the session, never from the request
    @GetMapping
    public AccountResponse getAccount(Principal principal) {
        Long userId = Long.valueOf(principal.getName());
        return AccountResponse.from(userService.getUser(userId));
    }

    @PutMapping
    public AccountResponse updateAccount(@Valid @RequestBody UpdateAccountRequest request, Principal principal) {
        Long userId = Long.valueOf(principal.getName());
        return AccountResponse.from(userService.updateProfile(userId, request.name(), request.email()));
    }
}