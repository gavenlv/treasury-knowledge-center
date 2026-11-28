package com.treasury.knowledge.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.storage")
public record StorageProperties(String backend, String localRoot, String bucket) {

    public StorageProperties {
        if (backend == null || backend.isBlank()) {
            backend = "local";
        }
        if (localRoot == null || localRoot.isBlank()) {
            localRoot = "./data/storage";
        }
    }
}
