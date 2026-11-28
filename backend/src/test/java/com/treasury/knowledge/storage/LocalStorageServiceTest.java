package com.treasury.knowledge.storage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LocalStorageServiceTest {

    @TempDir
    Path root;

    @Test
    void storesReadsAndDeletesObjects() {
        LocalStorageService storage = new LocalStorageService(new StorageProperties("local", root.toString(), null));

        storage.put("exam-evidence/attempt-1.json", "payload".getBytes(StandardCharsets.UTF_8), "application/json");

        assertThat(storage.get("exam-evidence/attempt-1.json"))
                .hasValueSatisfying(bytes -> assertThat(new String(bytes, StandardCharsets.UTF_8)).isEqualTo("payload"));
        assertThat(storage.backend()).isEqualTo("local");
        assertThat(storage.healthy()).isTrue();

        storage.delete("exam-evidence/attempt-1.json");

        assertThat(storage.get("exam-evidence/attempt-1.json")).isEmpty();
    }

    @Test
    void rejectsObjectNamesThatEscapeTheRoot() {
        LocalStorageService storage = new LocalStorageService(new StorageProperties("local", root.toString(), null));

        assertThatThrownBy(() -> storage.put("../escape.json", new byte[]{1}, "application/json"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
