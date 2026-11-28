package com.treasury.knowledge.certification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exam_attempts")
public class ExamAttempt {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "certification_id", nullable = false)
    private UUID certificationId;

    @Column(name = "certification_code", nullable = false)
    private String certificationCode;

    @Column(name = "certification_version", nullable = false)
    private String certificationVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AttemptStatus status;

    @Column(name = "question_count", nullable = false)
    private int questionCount;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    private Integer score;

    private Boolean passed;

    protected ExamAttempt() {
    }

    public ExamAttempt(UUID id, UUID userId, UUID certificationId, String certificationCode,
                       String certificationVersion, int questionCount, Instant startedAt, Instant expiresAt) {
        this.id = id;
        this.userId = userId;
        this.certificationId = certificationId;
        this.certificationCode = certificationCode;
        this.certificationVersion = certificationVersion;
        this.status = AttemptStatus.IN_PROGRESS;
        this.questionCount = questionCount;
        this.startedAt = startedAt;
        this.expiresAt = expiresAt;
    }

    public void submit(int score, boolean passed, Instant now) {
        this.status = AttemptStatus.SUBMITTED;
        this.score = score;
        this.passed = passed;
        this.submittedAt = now;
    }

    public void expire(Instant now) {
        this.status = AttemptStatus.EXPIRED;
        this.score = 0;
        this.passed = false;
        this.submittedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getCertificationId() {
        return certificationId;
    }

    public String getCertificationCode() {
        return certificationCode;
    }

    public String getCertificationVersion() {
        return certificationVersion;
    }

    public AttemptStatus getStatus() {
        return status;
    }

    public int getQuestionCount() {
        return questionCount;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public Integer getScore() {
        return score;
    }

    public Boolean getPassed() {
        return passed;
    }
}
