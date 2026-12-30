package com.restaurant.service;

import com.restaurant.model.User;
import com.restaurant.repository.UserRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import java.util.NoSuchElementException;

@Service
@Validated
public class UserService {
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
    }

    @Transactional
    public User updateProfile(Long userId,
                              @NotBlank @Size(max = 100) String name,
                              @NotBlank @Email @Size(max = 254) String email) {
        User user = getUser(userId);
        String cleanEmail = email.strip(); 
        boolean taken = userRepository.findByEmail(cleanEmail)
               .filter(other -> !other.getUserId().equals(userId))
               .isPresent();
        if (taken) {
            throw new IllegalStateException("That email is already in use"); 
        }
        user.setName(name.strip());
        user.setEmail(cleanEmail);
        return userRepository.save(user);
    }
}