package com.treasury.knowledge.storage;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component("storage")
public class StorageHealthIndicator implements HealthIndicator {

    private final StorageService storage;

    public StorageHealthIndicator(StorageService storage) {
        this.storage = storage;
    }

    @Override
    public Health health() {
        Health.Builder builder = storage.healthy() ? Health.up() : Health.down();
        return builder.withDetail("backend", storage.backend()).build();
    }
}
