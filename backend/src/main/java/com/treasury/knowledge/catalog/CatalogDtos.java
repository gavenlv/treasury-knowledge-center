package com.treasury.knowledge.catalog;

import java.util.List;
import java.util.UUID;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record TrackCard(
            UUID id,
            String code,
            String name,
            String tagline,
            String description,
            String accent,
            String icon,
            int moduleCount,
            int lessonCount,
            int completedLessons,
            int progressPercent,
            String nameZh,
            String taglineZh,
            String descriptionZh
    ) {
    }

    public record TrackDetail(TrackCard track, List<ModuleCard> modules) {
    }

    public record ModuleCard(
            UUID id,
            String code,
            String title,
            String summary,
            String level,
            int estimatedMinutes,
            int lessonCount,
            int completedLessons,
            int progressPercent,
            CertificationBrief certification,
            String titleZh,
            String summaryZh
    ) {
    }

    public record ModuleDetail(
            UUID id,
            String code,
            String title,
            String summary,
            String description,
            String level,
            int estimatedMinutes,
            String trackCode,
            String trackName,
            String trackAccent,
            List<String> outcomes,
            List<VideoDto> videos,
            List<LessonCard> lessons,
            CertificationBrief certification,
            int progressPercent,
            String titleZh,
            String summaryZh,
            String descriptionZh,
            List<String> outcomesZh,
            String trackNameZh
    ) {
    }

    public record LessonCard(
            UUID id,
            String title,
            String subtitle,
            int estimatedMinutes,
            String level,
            String status,
            boolean hasVideo,
            String videoSpeaker,
            int practiceCount,
            int practiceScore,
            int practiceTotal,
            String titleZh,
            String subtitleZh
    ) {
    }

    public record VideoDto(String title, String url, String speaker, String duration, String summary,
                           String titleZh, String summaryZh) {
    }

    public record CertificationBrief(
            UUID id,
            String code,
            String version,
            String title,
            int passScore,
            int questionCount,
            int durationMinutes,
            int validMonths,
            String status,
            String titleZh
    ) {
    }
}
