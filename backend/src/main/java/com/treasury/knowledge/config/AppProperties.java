package com.treasury.knowledge.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String jwtSecret,
        Duration tokenTtl,
        List<String> allowedOrigins,
        boolean seedEnabled
) {
    public AppProperties {
        if (tokenTtl == null) {
            tokenTtl = Duration.ofHours(8);
        }
        if (allowedOrigins == null) {
            allowedOrigins = List.of();
        }
    }
}
