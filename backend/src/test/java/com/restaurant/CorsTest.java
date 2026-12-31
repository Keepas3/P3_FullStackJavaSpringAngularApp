package com.restaurant;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "app.frontend-url=http://localhost:4200")
@AutoConfigureMockMvc
class CorsTest {
    private static final String ANGULAR = "http://localhost:4200";
    @Autowired private MockMvc api;

    @Test
    void angularCanCheckPermissionsBeforeSendingAnOrderEdit() throws Exception {
        api.perform(options("/api/orders/1")
                        .header("Origin", ANGULAR)
                        .header("Access-Control-Request-Method", "PUT")
                        .header("Access-Control-Request-Headers", "Content-Type, X-XSRF-TOKEN"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ANGULAR))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"))
                .andExpect(header().string("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE"))
                .andExpect(header().string("Access-Control-Allow-Headers", "Content-Type, X-XSRF-TOKEN"));
    }

    @Test
    void rejectsOtherOrigins() throws Exception {
        api.perform(get("/api/menu").header("Origin", "https://example.org"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void menuWorksWithAndWithoutAnOriginHeader() throws Exception {
        api.perform(get("/api/menu").header("Origin", ANGULAR))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ANGULAR));
        api.perform(get("/api/menu"))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void angularStillNeedsASessionAndCsrfProtection() throws Exception {
        api.perform(get("/api/account").header("Origin", ANGULAR))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Access-Control-Allow-Origin", ANGULAR));
        api.perform(post("/api/orders/guest").header("Origin", ANGULAR))
                .andExpect(status().isForbidden());
    }
}
