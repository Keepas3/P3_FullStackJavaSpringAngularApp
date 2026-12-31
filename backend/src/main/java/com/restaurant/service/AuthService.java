package com.restaurant.service;

import com.restaurant.model.User;
import com.restaurant.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final ApplicationEventPublisher events;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       ApplicationEventPublisher events) {
        this.events = events;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User register(String name, String email, String password) {
        if (userRepository.findByEmail(email).isPresent()) {
            throw new IllegalStateException("An account with that email already exists");
        }

        User user = new User();
        user.setName(name.strip());
        user.setEmail(email.strip());
        user.setPasswordHash(passwordEncoder.encode(password));
        User saved = userRepository.save(user);
        events.publishEvent(new CustomerEmail.Registered(saved.getEmail(), saved.getName()));
        return saved;
    }
    public User login(String email, String password) {
        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        return user;
    }
}