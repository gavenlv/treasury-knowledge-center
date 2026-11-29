package com.treasury.knowledge.studio;

import com.treasury.knowledge.catalog.AnswerOption;

import java.util.List;
import java.util.UUID;

public final class StudioDtos {

    private StudioDtos() {
    }

    public record ContentResponse(List<TrackNode> tracks, List<CertificationNode> certifications) {
    }

    public record TrackNode(UUID id, String code, String name, String nameZh, String tagline, String taglineZh,
                            String description, String descriptionZh, String accent, String icon, int sortOrder,
                            String status, List<ModuleNode> modules) {
    }

    public record ModuleNode(UUID id, String code, String title, String titleZh, String summary, String summaryZh,
                             String description, String descriptionZh, String level, int estimatedMinutes,
                             int sortOrder, String status, List<String> outcomes, List<String> outcomesZh,
                             List<LessonNode> lessons) {
    }

    public record LessonNode(UUID id, String title, String titleZh, String subtitle, String subtitleZh,
                             String contentMd, String contentMdZh, String level, int estimatedMinutes, int sortOrder,
                             String status, List<String> keyTakeaways, List<String> keyTakeawaysZh,
                             String videoTitle, String videoUrl, String videoSpeaker, String videoSummary,
                             String videoTitleZh, String videoSummaryZh) {
    }

    public record CertificationNode(UUID id, String code, String version, String title, String titleZh,
                                    String description, String descriptionZh, UUID moduleId, String moduleTitle,
                                    int passScore, int questionCount, int durationMinutes, int validMonths,
                                    String level, String lifecycleStatus, int sortOrder, int questionBankSize) {
    }

    public record QuestionNode(UUID id, String prompt, String promptZh, List<AnswerOption> options,
                               List<AnswerOption> optionsZh, List<String> correctOptions, String explanation,
                               String explanationZh, String difficulty, int sortOrder, UUID sourceLessonId) {
    }

    public record TrackRequest(String code, String name, String nameZh, String tagline, String taglineZh,
                               String description, String descriptionZh, String accent, String icon,
                               Integer sortOrder) {
    }

    public record ModuleRequest(String code, String title, String titleZh, String summary, String summaryZh,
                                String description, String descriptionZh, String level, Integer estimatedMinutes,
                                Integer sortOrder, List<String> outcomes, List<String> outcomesZh) {
    }

    public record LessonRequest(String title, String titleZh, String subtitle, String subtitleZh, String contentMd,
                                String contentMdZh, String level, Integer estimatedMinutes, Integer sortOrder,
                                List<String> keyTakeaways, List<String> keyTakeawaysZh, String videoTitle,
                                String videoUrl, String videoSpeaker, String videoSummary, String videoTitleZh,
                                String videoSummaryZh) {
    }

    public record CertificationRequest(String code, String version, String title, String titleZh, String description,
                                       String descriptionZh, UUID moduleId, Integer passScore, Integer questionCount,
                                       Integer durationMinutes, Integer validMonths, String level, Integer sortOrder) {
    }

    public record QuestionRequest(String prompt, String promptZh, String explanation, String explanationZh,
                                  List<AnswerOption> options, List<AnswerOption> optionsZh,
                                  List<String> correctOptions, String difficulty, Integer sortOrder,
                                  UUID sourceLessonId) {
    }

    public record StatusRequest(String status) {
    }

    public record StatusResponse(UUID id, String resource, String status) {
    }
}
