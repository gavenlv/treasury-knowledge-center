package com.treasury.knowledge.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "lessons")
public class Lesson {

    @Id
    private UUID id;

    @Column(name = "module_id", nullable = false)
    private UUID moduleId;

    @Column(nullable = false)
    private String title;

    private String subtitle;

    @Column(name = "content_md", nullable = false)
    private String contentMd;

    @Column(name = "title_zh")
    private String titleZh;

    @Column(name = "subtitle_zh")
    private String subtitleZh;

    @Column(name = "content_md_zh")
    private String contentMdZh;

    @Column(name = "video_title_zh")
    private String videoTitleZh;

    @Column(name = "video_summary_zh")
    private String videoSummaryZh;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "key_takeaways_zh_text")
    private List<String> keyTakeawaysZh;

    @Column(name = "video_title")
    private String videoTitle;

    @Column(name = "video_url")
    private String videoUrl;

    @Column(name = "video_speaker")
    private String videoSpeaker;

    @Column(name = "video_summary")
    private String videoSummary;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "key_takeaways_text")
    private List<String> keyTakeaways;

    @Column(name = "estimated_minutes", nullable = false)
    private int estimatedMinutes;

    @Column(nullable = false)
    private String level = "INTERMEDIATE";

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContentStatus status = ContentStatus.ACTIVE;

    protected Lesson() {
    }

    public Lesson(UUID id, UUID moduleId, String title, String subtitle, String contentMd, String videoTitle,
                  String videoUrl, String videoSpeaker, String videoSummary, List<String> keyTakeaways,
                  int estimatedMinutes, int sortOrder) {
        this.id = id;
        this.moduleId = moduleId;
        this.title = title;
        this.subtitle = subtitle;
        this.contentMd = contentMd;
        this.videoTitle = videoTitle;
        this.videoUrl = videoUrl;
        this.videoSpeaker = videoSpeaker;
        this.videoSummary = videoSummary;
        this.keyTakeaways = keyTakeaways;
        this.estimatedMinutes = estimatedMinutes;
        this.sortOrder = sortOrder;
    }

    public UUID getId() {
        return id;
    }

    public UUID getModuleId() {
        return moduleId;
    }

    public String getTitle() {
        return title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public String getContentMd() {
        return contentMd;
    }

    public String getVideoTitle() {
        return videoTitle;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public String getVideoSpeaker() {
        return videoSpeaker;
    }

    public String getVideoSummary() {
        return videoSummary;
    }

    public List<String> getKeyTakeaways() {
        return keyTakeaways;
    }

    public int getEstimatedMinutes() {
        return estimatedMinutes;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public String getLevel() {
        return level;
    }

    public ContentStatus getStatus() {
        return status;
    }

    public void setStatus(ContentStatus status) {
        this.status = status;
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

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public void setContentMd(String contentMd) {
        this.contentMd = contentMd;
    }

    public void setVideoTitle(String videoTitle) {
        this.videoTitle = videoTitle;
    }

    public void setVideoUrl(String videoUrl) {
        this.videoUrl = videoUrl;
    }

    public void setVideoSpeaker(String videoSpeaker) {
        this.videoSpeaker = videoSpeaker;
    }

    public void setVideoSummary(String videoSummary) {
        this.videoSummary = videoSummary;
    }

    public void setKeyTakeaways(List<String> keyTakeaways) {
        this.keyTakeaways = keyTakeaways;
    }

    public void setEstimatedMinutes(int estimatedMinutes) {
        this.estimatedMinutes = estimatedMinutes;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public void setTitleZh(String titleZh) {
        this.titleZh = titleZh;
    }

    public String getSubtitleZh() {
        return subtitleZh;
    }

    public void setSubtitleZh(String subtitleZh) {
        this.subtitleZh = subtitleZh;
    }

    public String getContentMdZh() {
        return contentMdZh;
    }

    public void setContentMdZh(String contentMdZh) {
        this.contentMdZh = contentMdZh;
    }

    public String getVideoTitleZh() {
        return videoTitleZh;
    }

    public void setVideoTitleZh(String videoTitleZh) {
        this.videoTitleZh = videoTitleZh;
    }

    public String getVideoSummaryZh() {
        return videoSummaryZh;
    }

    public void setVideoSummaryZh(String videoSummaryZh) {
        this.videoSummaryZh = videoSummaryZh;
    }

    public List<String> getKeyTakeawaysZh() {
        return keyTakeawaysZh;
    }

    public void setKeyTakeawaysZh(List<String> keyTakeawaysZh) {
        this.keyTakeawaysZh = keyTakeawaysZh;
    }
}
