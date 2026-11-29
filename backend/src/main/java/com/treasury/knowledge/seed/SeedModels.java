package com.treasury.knowledge.seed;

import java.util.List;

public final class SeedModels {

    private SeedModels() {
    }

    public record ContentFile(List<TrackSeed> tracks, List<CertificationSeed> certifications) {
        public ContentFile {
            tracks = tracks == null ? List.of() : tracks;
            certifications = certifications == null ? List.of() : certifications;
        }
    }

    public record TrackSeed(String code, String name, String tagline, String description, String accent,
                            String icon, Integer sortOrder, List<ModuleSeed> modules) {
        public TrackSeed {
            modules = modules == null ? List.of() : modules;
        }
    }

    public record ModuleSeed(String code, String title, String summary, String description, String level,
                             Integer estimatedMinutes, Integer sortOrder, List<String> outcomes,
                             List<VideoSeed> videos, List<LessonSeed> lessons) {
        public ModuleSeed {
            outcomes = outcomes == null ? List.of() : outcomes;
            videos = videos == null ? List.of() : videos;
            lessons = lessons == null ? List.of() : lessons;
        }
    }

    public record LessonSeed(String title, String subtitle, Integer estimatedMinutes, String level,
                             String contentMd, List<String> keyTakeaways, VideoSeed video,
                             List<QuestionSeed> practice) {
        public LessonSeed {
            keyTakeaways = keyTakeaways == null ? List.of() : keyTakeaways;
            practice = practice == null ? List.of() : practice;
        }
    }

    public record VideoSeed(String title, String url, String speaker, String duration, String summary) {
    }

    public record QuestionSeed(String prompt, List<String> options, List<String> correct, String explanation,
                               String difficulty, Integer lessonOrder) {
    }

    public record CertificationSeed(String code, String version, String title, String description, String moduleCode,
                                    String level, Integer passScore, Integer durationMinutes, Integer validMonths,
                                    String lifecycleStatus, String effectiveFrom, String retiredAt,
                                    Integer sortOrder, Integer questionCount, List<QuestionSeed> questions) {
        public CertificationSeed {
            questions = questions == null ? List.of() : questions;
        }
    }
}
