package com.treasury.knowledge.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "modules")
public class LearningModule {

    @Id
    private UUID id;

    @Column(name = "track_id", nullable = false)
    private UUID trackId;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String title;

    private String summary;

    private String description;

    @Column(name = "title_zh")
    private String titleZh;

    @Column(name = "summary_zh")
    private String summaryZh;

    @Column(name = "description_zh")
    private String descriptionZh;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "outcomes_zh_text")
    private List<String> outcomesZh;

    @Column(nullable = false)
    private String level;

    @Column(name = "estimated_minutes", nullable = false)
    private int estimatedMinutes;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContentStatus status;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "outcomes_text")
    private List<String> outcomes;

    @Convert(converter = JsonConverters.VideoListConverter.class)
    @Column(name = "videos_text")
    private List<VideoLink> videos;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected LearningModule() {
    }

    public LearningModule(UUID id, UUID trackId, String code, String title, String summary, String description,
                          String level, int estimatedMinutes, int sortOrder, ContentStatus status,
                          List<String> outcomes, List<VideoLink> videos, Instant createdAt) {
        this.id = id;
        this.trackId = trackId;
        this.code = code;
        this.title = title;
        this.summary = summary;
        this.description = description;
        this.level = level;
        this.estimatedMinutes = estimatedMinutes;
        this.sortOrder = sortOrder;
        this.status = status;
        this.outcomes = outcomes;
        this.videos = videos;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getTrackId() {
        return trackId;
    }

    public String getCode() {
        return code;
    }

    public String getTitle() {
        return title;
    }

    public String getSummary() {
        return summary;
    }

    public String getDescription() {
        return description;
    }

    public String getLevel() {
        return level;
    }

    public int getEstimatedMinutes() {
        return estimatedMinutes;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public ContentStatus getStatus() {
        return status;
    }

    public List<String> getOutcomes() {
        return outcomes;
    }

    public List<VideoLink> getVideos() {
        return videos;
    }

    public void setVideos(List<VideoLink> videos) {
        this.videos = videos;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getTitleZh() {
        return titleZh;
    }

    public void setTrackId(UUID trackId) {
        this.trackId = trackId;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setSummary(String summary) {
        this.summary = summary;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setLevel(String level) {
        this.level = level;
    }

    public void setEstimatedMinutes(int estimatedMinutes) {
        this.estimatedMinutes = estimatedMinutes;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public void setStatus(ContentStatus status) {
        this.status = status;
    }

    public void setOutcomes(List<String> outcomes) {
        this.outcomes = outcomes;
    }

    public void setTitleZh(String titleZh) {
        this.titleZh = titleZh;
    }

    public String getSummaryZh() {
        return summaryZh;
    }

    public void setSummaryZh(String summaryZh) {
        this.summaryZh = summaryZh;
    }

    public String getDescriptionZh() {
        return descriptionZh;
    }

    public void setDescriptionZh(String descriptionZh) {
        this.descriptionZh = descriptionZh;
    }

    public List<String> getOutcomesZh() {
        return outcomesZh;
    }

    public void setOutcomesZh(List<String> outcomesZh) {
        this.outcomesZh = outcomesZh;
    }
}
