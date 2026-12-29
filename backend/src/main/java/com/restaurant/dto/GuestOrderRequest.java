package com.restaurant.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// brower sends only Ids and quantities, prices always come from the db
public record GuestOrderRequest(
    @NotBlank @Email @Size(max = 254) String email,
    @NotEmpty @Size(max = 50) List<@NotNull @Valid Item> items
) {
    public record Item(
        @NotNull Long itemId, 
        @NotNull @Min(1) @Max(99) Integer quantity
    ) {
    }
}