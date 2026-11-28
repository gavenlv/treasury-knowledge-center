package com.treasury.knowledge.certification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.treasury.knowledge.storage.StorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Writes an immutable JSON snapshot of a submitted attempt to object storage as audit evidence.
 * Storage failures never block the learner: they are logged for operators.
 */
@Component
public class AttemptEvidenceRecorder {

    private static final Logger log = LoggerFactory.getLogger(AttemptEvidenceRecorder.class);

    private final StorageService storage;
    private final ObjectMapper mapper;

    public AttemptEvidenceRecorder(StorageService storage, ObjectMapper mapper) {
        this.storage = storage;
        this.mapper = mapper;
    }

    public void record(UUID attemptId, Object payload) {
        try {
            String objectName = "exam-evidence/" + attemptId + ".json";
            storage.put(objectName, mapper.writeValueAsBytes(payload), "application/json");
        } catch (Exception ex) {
            log.warn("Unable to persist exam evidence for attempt {}: {}", attemptId, ex.getMessage());
        }
    }
}
