package com.treasury.knowledge.storage;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

/**
 * Filesystem-backed storage used for local development and tests.
 */
@Service
@ConditionalOnProperty(name = "app.storage.backend", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    private final Path root;

    public LocalStorageService(StorageProperties properties) {
        this.root = Path.of(properties.localRoot());
    }

    @Override
    public void put(String objectName, byte[] content, String contentType) {
        try {
            Path target = resolve(objectName);
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException ex) {
            throw new UncheckedIOException("Unable to write object " + objectName, ex);
        }
    }

    @Override
    public Optional<byte[]> get(String objectName) {
        Path target = resolve(objectName);
        if (!Files.exists(target)) {
            return Optional.empty();
        }
        try {
            return Optional.of(Files.readAllBytes(target));
        } catch (IOException ex) {
            throw new UncheckedIOException("Unable to read object " + objectName, ex);
        }
    }

    @Override
    public void delete(String objectName) {
        try {
            Files.deleteIfExists(resolve(objectName));
        } catch (IOException ex) {
            throw new UncheckedIOException("Unable to delete object " + objectName, ex);
        }
    }

    @Override
    public String backend() {
        return "local";
    }

    @Override
    public boolean healthy() {
        try {
            Files.createDirectories(root);
            return Files.isWritable(root);
        } catch (IOException ex) {
            return false;
        }
    }

    private Path resolve(String objectName) {
        Path target = root.resolve(objectName).normalize();
        if (!target.startsWith(root.normalize())) {
            throw new IllegalArgumentException("Object name escapes the storage root: " + objectName);
        }
        return target;
    }
}
