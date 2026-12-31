package com.restaurant.exception;

import com.restaurant.dto.RegisterRequest;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.web.bind.MethodArgumentNotValidException;

import java.util.Map;
import java.util.NoSuchElementException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GlobalExceptionHandlerTest {
    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void validationListsEachFieldOnceWithoutReturningThePassword() {
        var request = new RegisterRequest("Sam", "invalid", "short");
        var binding = new BeanPropertyBindingResult(request, "registration");
        binding.rejectValue("email", "Email", "Enter a valid email.");
        binding.rejectValue("password", "Size", "Use at least eight characters.");
        binding.rejectValue("password", "Invalid", "Try another password.");
        var exception = mock(MethodArgumentNotValidException.class);
        when(exception.getBindingResult()).thenReturn(binding);

        var problem = handler.validationFailed(exception);

        assertEquals(HttpStatus.BAD_REQUEST.value(), problem.getStatus());
        assertEquals(Map.of("email", "Enter a valid email.", "password", "Use at least eight characters."),
                problem.getProperties().get("errors"));
    }

    @Test
    void missingOrderReturnsNotFound() {
        var problem = handler.notFound(new NoSuchElementException("Order not found"));
        assertEquals(404, problem.getStatus());
        assertEquals("Order not found", problem.getDetail());
    }

    @Test
    void orderConflictExplainsWhyTheChangeWasRejected() {
        var problem = handler.conflict(new IllegalStateException("Only pending orders can be changed"));
        assertEquals(409, problem.getStatus());
        assertEquals("Only pending orders can be changed", problem.getDetail());
    }

    @Test
    void databaseConflictKeepsInternalDetailsPrivate() {
        var problem = handler.duplicate(new DataIntegrityViolationException("internal database details"));
        assertEquals(409, problem.getStatus());
        assertEquals("That change conflicts with existing data", problem.getDetail());
    }
}
