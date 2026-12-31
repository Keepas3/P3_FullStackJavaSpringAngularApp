package com.restaurant;

import com.restaurant.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthenticationTest {
    @Autowired private MockMvc api;
    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder passwords;

    private final String email = UUID.randomUUID() + "@example.com";
    private final String password = "test-password";

    private String registration(String address) {
        return """
                {"name":"Test Customer","email":"%s","password":"%s"}
                """.formatted(address, password);
    }

    private void register() throws Exception {
        api.perform(post("/api/register").with(csrf())
                        .contentType(APPLICATION_JSON).content(registration(email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void registrationStoresAHashAndKeepsItOutOfTheResponse() throws Exception {
        register();
        String hash = users.findByEmail(email).orElseThrow().getPasswordHash();
        assertNotEquals(password, hash);
        assertTrue(passwords.matches(password, hash));
    }

    @Test
    void rejectsDuplicateEmailEvenWithDifferentCapitalization() throws Exception {
        register();
        api.perform(post("/api/register").with(csrf())
                        .contentType(APPLICATION_JSON).content(registration(email.toUpperCase())))
                .andExpect(status().isConflict());
    }

    @Test
    void incorrectPasswordDoesNotSignInTheCustomer() throws Exception {
        register();
        var result = api.perform(post("/api/login").with(csrf()).contentType(APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"incorrect"}
                                """.formatted(email)))
                .andExpect(status().isBadRequest())
                .andReturn();
        assertNull(result.getRequest().getSession(false));
    }

    @Test
    void loginOpensAnAccountSessionAndLogoutEndsIt() throws Exception {
        register();
        var result = api.perform(post("/api/login").with(csrf()).contentType(APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();

        var session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session);
        api.perform(get("/api/account").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));
        api.perform(post("/api/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());
        assertTrue(session.isInvalid());
        api.perform(get("/api/account")).andExpect(status().isUnauthorized());
    }
}
