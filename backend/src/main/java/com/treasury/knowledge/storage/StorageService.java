package com.treasury.knowledge.storage;

import java.util.Optional;

/**
 * Object storage for artefacts that do not belong in the relational database
 * (for example exam evidence snapshots).
 */
public interface StorageService {

    void put(String objectName, byte[] content, String contentType);

    Optional<byte[]> get(String objectName);

    void delete(String objectName);

    /** Short identifier shown in health output, e.g. "local" or "gcs". */
    String backend();

    /** Best-effort health probe used by the readiness endpoint. */
    default boolean healthy() {
        return true;
    }
}
