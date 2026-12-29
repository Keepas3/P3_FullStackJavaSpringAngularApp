package com.restaurant.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.stereotype.Component;

@Component
public class TrackingTokens {
    private final SecureRandom random = new SecureRandom(); 

    // so the raw token only goes into the guest's email and the db only stores its hash
    public String newToken() {
        byte[] bytes = new byte[32]; 
        random.nextBytes(bytes); // this genreates user-specified number of random bytes
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes); 
    }

    public String hash(String token) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex((sha256.digest(token.getBytes(StandardCharsets.UTF_8))));

        }
        catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available");
        }
    }
}
