package com.treasury.knowledge.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "certifications")
public class Certification {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String version;

    @Column(nullable = false)
    private String title;

    private String description;

    @Column(name = "title_zh")
    private String titleZh;

    @Column(name = "description_zh")
    private String descriptionZh;

    @Column(name = "module_id", nullable = false)
    private UUID moduleId;

    @Column(name = "pass_score", nullable = false)
    private int passScore;

    @Column(name = "question_count", nullable = false)
    private int questionCount;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "valid_months", nullable = false)
    private int validMonths;

    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_status", nullable = false)
    private ContentStatus lifecycleStatus;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "retired_at")
    private LocalDate retiredAt;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "level")
    private String level;

    protected Certification() {
    }

    public Certification(UUID id, String code, String version, String title, String description, UUID moduleId,
                         int passScore, int questionCount, int durationMinutes, int validMonths,
                         ContentStatus lifecycleStatus, LocalDate effectiveFrom, LocalDate retiredAt, int sortOrder) {
        this.id = id;
        this.code = code;
        this.version = version;
        this.title = title;
        this.description = description;
        this.moduleId = moduleId;
        this.passScore = passScore;
        this.questionCount = questionCount;
        this.durationMinutes = durationMinutes;
        this.validMonths = validMonths;
        this.lifecycleStatus = lifecycleStatus;
        this.effectiveFrom = effectiveFrom;
        this.retiredAt = retiredAt;
        this.sortOrder = sortOrder;
    }

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getVersion() {
        return version;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public UUID getModuleId() {
        return moduleId;
    }

    public int getPassScore() {
        return passScore;
    }

    public int getQuestionCount() {
        return questionCount;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public int getValidMonths() {
        return validMonths;
    }

    public ContentStatus getLifecycleStatus() {
        return lifecycleStatus;
    }

    public LocalDate getEffectiveFrom() {
        return effectiveFrom;
    }

    public LocalDate getRetiredAt() {
        return retiredAt;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public String getLevel() {
        return level;
    }

    public void setLevel(String level) {
        this.level = level;
    }

    public String getTitleZh() {
        return titleZh;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setModuleId(UUID moduleId) {
        this.moduleId = moduleId;
    }

    public void setPassScore(int passScore) {
        this.passScore = passScore;
    }

    public void setQuestionCount(int questionCount) {
        this.questionCount = questionCount;
    }

    public void setDurationMinutes(int durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public void setValidMonths(int validMonths) {
        this.validMonths = validMonths;
    }

    public void setLifecycleStatus(ContentStatus lifecycleStatus) {
        this.lifecycleStatus = lifecycleStatus;
    }

    public void setEffectiveFrom(LocalDate effectiveFrom) {
        this.effectiveFrom = effectiveFrom;
    }

    public void setRetiredAt(LocalDate retiredAt) {
        this.retiredAt = retiredAt;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public void setTitleZh(String titleZh) {
        this.titleZh = titleZh;
    }

    public String getDescriptionZh() {
        return descriptionZh;
    }

    public void setDescriptionZh(String descriptionZh) {
        this.descriptionZh = descriptionZh;
    }
}
