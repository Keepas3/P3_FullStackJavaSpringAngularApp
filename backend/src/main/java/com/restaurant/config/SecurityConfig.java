package com.restaurant.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class SecurityConfig{
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            // Temporarily disabled
            .csrf(csrf -> csrf.disable())

            // Configure access rules
            .authorizeHttpRequests(auth -> auth

                // Anyone can view the menu
                .requestMatchers(HttpMethod.GET, "/api/menu")
                .permitAll()

                // Anyone can register, log in or place a guest order
                .requestMatchers(HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login",
                    "/api/guest-orders"
                ).permitAll()

                // Anyone can receive error responses
                .requestMatchers("/error")
                .permitAll()

                // Everything else requires authentication
                .anyRequest()
                .authenticated()
            )

            // Return 401 when authentication is required
            .exceptionHandling(e -> e.authenticationEntryPoint(
                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)
            ));

        // Build and return the security filter chain
        return http.build();

    }
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}