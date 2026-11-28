package com.treasury.knowledge.progress;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "lesson_progress")
public class LessonProgress {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "lesson_id", nullable = false)
    private UUID lessonId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProgressStatus status;

    @Column(name = "practice_score", nullable = false)
    private int practiceScore;

    @Column(name = "practice_total", nullable = false)
    private int practiceTotal;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected LessonProgress() {
    }

    public LessonProgress(UUID id, UUID userId, UUID lessonId, ProgressStatus status, int practiceScore,
                          int practiceTotal, Instant completedAt, Instant updatedAt) {
        this.id = id;
        this.userId = userId;
        this.lessonId = lessonId;
        this.status = status;
        this.practiceScore = practiceScore;
        this.practiceTotal = practiceTotal;
        this.completedAt = completedAt;
        this.updatedAt = updatedAt;
    }

    public void recordPractice(int score, int total, Instant now) {
        this.practiceScore = score;
        this.practiceTotal = total;
        this.updatedAt = now;
        if (this.status == null) {
            this.status = ProgressStatus.IN_PROGRESS;
        }
    }

    public void complete(Instant now) {
        this.status = ProgressStatus.COMPLETED;
        this.completedAt = now;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getLessonId() {
        return lessonId;
    }

    public ProgressStatus getStatus() {
        return status;
    }

    public int getPracticeScore() {
        return practiceScore;
    }

    public int getPracticeTotal() {
        return practiceTotal;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
