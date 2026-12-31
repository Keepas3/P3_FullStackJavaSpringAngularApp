package com.restaurant.dto;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@NotBlank
@Email
@Size(max = 254)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = PublicEmail.Domain.class)
public @interface PublicEmail {
    String message() default "Enter a valid email address.";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Domain implements ConstraintValidator<PublicEmail, String> {
        private final Set<String> endings;

        public Domain() throws IOException {
            // Offline snapshot from https://data.iana.org/TLD/tlds-alpha-by-domain.txt
            endings = new ClassPathResource("tlds.txt").getContentAsString(StandardCharsets.US_ASCII)
                    .lines().filter(line -> !line.startsWith("#")).collect(Collectors.toSet());
        }

        @Override
        public boolean isValid(String email, ConstraintValidatorContext context) {
            if (email == null) return true; // @NotBlank handles missing values
            int dot = email.lastIndexOf('.');
            return dot > email.lastIndexOf('@') + 1
                    && endings.contains(email.substring(dot + 1).toUpperCase(Locale.ROOT));
        }
    }
}
