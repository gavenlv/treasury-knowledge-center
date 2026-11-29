package com.treasury.knowledge.certification;

import com.treasury.knowledge.learning.LearningDtos;
import jakarta.validation.constraints.NotEmpty;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ExamDtos {

    private ExamDtos() {
    }

    public record CertificationCard(
            UUID id,
            String code,
            String version,
            String title,
            String description,
            String moduleTitle,
            String moduleId,
            String trackCode,
            String trackName,
            String trackAccent,
            int passScore,
            int questionCount,
            int durationMinutes,
            int validMonths,
            String status,
            String level,
            UserCertState userState,
            String titleZh,
            String descriptionZh,
            String moduleTitleZh,
            String trackNameZh
    ) {
    }

    public record UserCertState(
            boolean eligible,
            String ineligibleReason,
            boolean passed,
            boolean expired,
            boolean superseded,
            Integer bestScore,
            Instant badgeExpiresAt,
            UUID activeAttemptId
    ) {
    }

    public record CertificationDetail(CertificationCard certification, List<String> rules,
                                      List<AttemptBrief> history) {
    }

    public record AttemptBrief(UUID id, Instant startedAt, Instant submittedAt, Integer score, Boolean passed,
                               String status) {
    }

    public record StartAttemptResponse(UUID attemptId, String certificationTitle, String certificationVersion,
                                       Instant startedAt, Instant expiresAt, int questionCount,
                                       int durationMinutes) {
    }

    public record LearningSource(
            UUID lessonId,
            String lessonTitle,
            String lessonTitleZh,
            UUID moduleId,
            String moduleTitle,
            String moduleTitleZh
    ) {
    }

    public record ExamQuestion(UUID id, String prompt, List<LearningDtos.Option> options, String difficulty,
                               String promptZh, LearningSource source) {
    }

    public record AttemptRunner(UUID attemptId, String certificationTitle, String certificationVersion,
                                int durationMinutes, int passScore, Instant expiresAt,
                                List<ExamQuestion> questions, String certificationTitleZh) {
    }

    public record SubmitAttemptRequest(@NotEmpty(message = "Submit at least one answer.") List<LearningDtos.AnswerInput> answers) {
    }

    public record ExamQuestionResult(UUID questionId, String prompt, List<LearningDtos.Option> options,
                                     List<String> selected, List<String> correctOptions, boolean correct,
                                     String explanation, String promptZh, String explanationZh) {
    }

    public record AttemptResult(
            UUID attemptId,
            String certificationCode,
            String certificationVersion,
            String certificationTitle,
            int score,
            int correctCount,
            int questionCount,
            boolean passed,
            int passScore,
            Instant submittedAt,
            List<ExamQuestionResult> results,
            BadgeDto badge,
            String certificationTitleZh
    ) {
    }

    public record BadgeDto(
            UUID id,
            String certificationCode,
            String certificationTitle,
            String version,
            String moduleTitle,
            String trackCode,
            int score,
            Instant issuedAt,
            Instant expiresAt,
            String status,
            String certificationTitleZh,
            String moduleTitleZh
    ) {
    }
}
