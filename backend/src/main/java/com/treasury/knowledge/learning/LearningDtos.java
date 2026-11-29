package com.treasury.knowledge.learning;

import com.treasury.knowledge.catalog.CatalogDtos;
import com.treasury.knowledge.certification.ExamDtos;
import jakarta.validation.constraints.NotEmpty;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class LearningDtos {

    private LearningDtos() {
    }

    public record Option(String id, String text, String textZh) {
    }

    public record PracticeQuestion(UUID id, String prompt, List<Option> options, String difficulty,
                                   String promptZh) {
    }

    public record LessonDetail(
            UUID id,
            UUID moduleId,
            String moduleTitle,
            String moduleCode,
            String trackCode,
            String trackName,
            String trackAccent,
            String title,
            String subtitle,
            String contentMd,
            CatalogDtos.VideoDto video,
            List<String> keyTakeaways,
            int estimatedMinutes,
            String level,
            String status,
            int practiceScore,
            int practiceTotal,
            List<PracticeQuestion> practiceQuestions,
            int lessonIndex,
            int lessonCount,
            UUID previousLessonId,
            UUID nextLessonId,
            String moduleTitleZh,
            String trackNameZh,
            String titleZh,
            String subtitleZh,
            String contentMdZh,
            List<String> keyTakeawaysZh
    ) {
    }

    public record AnswerInput(UUID questionId, List<String> selected) {
        public AnswerInput {
            selected = selected == null ? List.of() : List.copyOf(selected);
        }
    }

    public record PracticeCheckRequest(@NotEmpty(message = "Answer at least one question.") List<AnswerInput> answers) {
    }

    public record QuestionFeedback(UUID questionId, boolean correct, List<String> correctOptions, String explanation,
                                   String explanationZh) {
    }

    public record PracticeCheckResponse(int score, int total, boolean allCorrect,
                                        List<QuestionFeedback> results) {
    }

    public record ProgressCheckResponse(String status, int practiceScore, int practiceTotal, Instant completedAt) {
    }

    public record OverviewStats(int lessonsCompleted, int lessonsTotal, int activeBadges, int modulesStarted,
                                int certificationsAvailable) {
    }

    public record ContinueItem(
            UUID lessonId,
            String lessonTitle,
            UUID moduleId,
            String moduleTitle,
            String trackCode,
            String trackName,
            String trackAccent,
            int progressPercent,
            String status,
            String lessonTitleZh,
            String moduleTitleZh
    ) {
    }

    public record ExpiringBadge(String certificationTitle, String version, Instant expiresAt, long daysLeft,
                                String certificationTitleZh) {
    }

    public record Overview(
            com.treasury.knowledge.auth.UserDto user,
            OverviewStats stats,
            List<ContinueItem> continueLearning,
            List<ExamDtos.BadgeDto> badges,
            List<ExpiringBadge> expiringSoon,
            List<ExamDtos.CertificationCard> certifications
    ) {
    }
}
