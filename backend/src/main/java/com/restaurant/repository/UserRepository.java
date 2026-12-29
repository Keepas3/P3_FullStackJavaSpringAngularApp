package com.restaurant.repository;

import com.restaurant.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("SELECT u FROM User u WHERE lower(trim(u.email)) = lower(trim(:email))")
    Optional<User> findByEmail(@Param("email") String email);
}