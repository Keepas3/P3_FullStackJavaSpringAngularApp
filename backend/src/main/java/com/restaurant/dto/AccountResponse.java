package com.restaurant.dto;

import com.restaurant.model.User;

public record AccountResponse(String name, String email) {
    public static AccountResponse from(User user) {
        return new AccountResponse(user.getName(), user.getEmail());
    }
}