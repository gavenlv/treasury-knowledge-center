package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.CatalogService;
import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.catalog.LearningModule;
import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionRepository;
import com.treasury.knowledge.catalog.Track;
import com.treasury.knowledge.catalog.TrackRepository;
import com.treasury.knowledge.common.ApiException;
import com.treasury.knowledge.common.GradingPolicy;
import com.treasury.knowledge.learning.LearningDtos;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.LessonProgressRepository;
import com.treasury.knowledge.progress.ProgressStatus;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ExamService {

    private final CertificationRepository certifications;
    private final QuestionRepository questions;
    private final LessonRepository lessons;
    private final LessonProgressRepository progressRepository;
    private final ExamAttemptRepository attempts;
    private final ExamAnswerRepository answers;
    private final BadgeRepository badges;
    private final ModuleRepository modules;
    private final TrackRepository tracks;
    private final BadgeStatusService badgeStatusService;
    private final GradingPolicy gradingPolicy;
    private final ExamPaperFactory paperFactory;
    private final ExamAttemptQuestionRepository attemptQuestions;
    private final AttemptEvidenceRecorder evidenceRecorder;

    public ExamService(CertificationRepository certifications, QuestionRepository questions, LessonRepository lessons,
                       LessonProgressRepository progressRepository, ExamAttemptRepository attempts,
                       ExamAnswerRepository answers, BadgeRepository badges, ModuleRepository modules,
                       TrackRepository tracks, BadgeStatusService badgeStatusService, GradingPolicy gradingPolicy,
                       ExamPaperFactory paperFactory, ExamAttemptQuestionRepository attemptQuestions,
                       AttemptEvidenceRecorder evidenceRecorder) {
        this.certifications = certifications;
        this.questions = questions;
        this.lessons = lessons;
        this.progressRepository = progressRepository;
        this.attempts = attempts;
        this.answers = answers;
        this.badges = badges;
        this.modules = modules;
        this.tracks = tracks;
        this.badgeStatusService = badgeStatusService;
        this.gradingPolicy = gradingPolicy;
        this.paperFactory = paperFactory;
        this.attemptQuestions = attemptQuestions;
        this.evidenceRecorder = evidenceRecorder;
    }

    @Transactional(readOnly = true)
    public List<ExamDtos.CertificationCard> listCertifications(UUID userId) {
        List<Certification> active = certifications.findAllByLifecycleStatusOrderBySortOrderAsc(ContentStatus.ACTIVE);
        Map<UUID, LearningModule> moduleMap = modules.findAll().stream()
                .collect(Collectors.toMap(LearningModule::getId, module -> module));
        Map<UUID, Track> trackMap = tracks.findAll().stream()
                .collect(Collectors.toMap(Track::getId, track -> track));
        Map<UUID, List<Lesson>> lessonsByModule = lessons.findAll().stream()
                .collect(Collectors.groupingBy(Lesson::getModuleId));
        Map<UUID, LessonProgress> progressByLesson = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(LessonProgress::getLessonId, item -> item));
        List<ExamAttempt> userAttempts = attempts.findByUserIdOrderByStartedAtDesc(userId);
        Map<UUID, Badge> badgesByCert = badges.findByUserIdOrderByIssuedAtDesc(userId).stream()
                .collect(Collectors.toMap(Badge::getCertificationId, badge -> badge, (a, b) -> a));

        Instant now = Instant.now();
        List<ExamDtos.CertificationCard> result = new ArrayList<>();
        for (Certification certification : active) {
            result.add(toCard(certification, moduleMap, trackMap, lessonsByModule, progressByLesson, badgesByCert,
                    userAttempts, now));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public ExamDtos.CertificationDetail getCertification(UUID certificationId, UUID userId) {
        Certification certification = certifications.findById(certificationId)
                .orElseThrow(() -> ApiException.notFound("Certification not found."));
        if (certification.getLifecycleStatus() != ContentStatus.ACTIVE) {
            throw ApiException.notFound("Certification not found.");
        }
        Map<UUID, LearningModule> moduleMap = modules.findAll().stream()
                .collect(Collectors.toMap(LearningModule::getId, module -> module));
        Map<UUID, Track> trackMap = tracks.findAll().stream()
                .collect(Collectors.toMap(Track::getId, track -> track));
        Map<UUID, List<Lesson>> lessonsByModule = lessons.findAll().stream()
                .collect(Collectors.groupingBy(Lesson::getModuleId));
        Map<UUID, LessonProgress> progressByLesson = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(LessonProgress::getLessonId, item -> item));
        List<ExamAttempt> userAttempts = attempts.findByUserIdOrderByStartedAtDesc(userId);
        Map<UUID, Badge> badgesByCert = badges.findByUserIdOrderByIssuedAtDesc(userId).stream()
                .collect(Collectors.toMap(Badge::getCertificationId, badge -> badge, (a, b) -> a));

        ExamDtos.CertificationCard card = toCard(certification, moduleMap, trackMap, lessonsByModule,
                progressByLesson, badgesByCert, userAttempts, Instant.now());
        String prerequisite = certification.getLevel() == null
                ? "All lessons and knowledge checks in the module"
                : "All " + levelLabel(certification.getLevel()) + "-level lessons and knowledge checks";
        List<String> rules = List.of(
                "Timed, closed-book assessment — the timer starts as soon as you begin.",
                "Every question is multiple-select. Select all correct options; partial matches score zero.",
                "You need " + certification.getPassScore() + "% to pass. " + certification.getQuestionCount()
                        + " questions in " + certification.getDurationMinutes() + " minutes.",
                "A pass issues a badge valid for " + certification.getValidMonths()
                        + " months. New versions supersede older badges.",
                prerequisite + " must be completed before you can start."
        );
        List<ExamDtos.AttemptBrief> history = userAttempts.stream()
                .filter(attempt -> attempt.getCertificationId().equals(certificationId))
                .map(attempt -> new ExamDtos.AttemptBrief(attempt.getId(), attempt.getStartedAt(),
                        attempt.getSubmittedAt(), attempt.getScore(), attempt.getPassed(),
                        attempt.getStatus().name()))
                .toList();
        return new ExamDtos.CertificationDetail(card, rules, history);
    }

    @Transactional
    public ExamDtos.StartAttemptResponse startAttempt(UUID certificationId, UUID userId) {
        Certification certification = certifications.findById(certificationId)
                .orElseThrow(() -> ApiException.notFound("Certification not found."));
        if (certification.getLifecycleStatus() != ContentStatus.ACTIVE) {
            throw ApiException.conflict("certification_retired", "This certification version is retired.");
        }
        ensureEligible(certification, userId);

        Instant now = Instant.now();
        Optional<ExamAttempt> openAttempt = attempts
                .findFirstByUserIdAndCertificationIdAndStatus(userId, certificationId, AttemptStatus.IN_PROGRESS);
        if (openAttempt.isPresent()) {
            ExamAttempt existing = openAttempt.get();
            if (existing.getExpiresAt().isAfter(now)) {
                return toStartResponse(existing, certification);
            }
            existing.expire(now);
            attempts.save(existing);
        }

        List<Question> bank = questions.findByCertificationIdOrderBySortOrderAsc(certificationId);
        if (bank.isEmpty()) {
            throw ApiException.conflict("exam_not_ready", "Exam questions are not published yet.");
        }
        int questionCount = Math.min(Math.max(1, certification.getQuestionCount()), bank.size());
        ExamAttempt attempt = new ExamAttempt(UUID.randomUUID(), userId, certificationId, certification.getCode(),
                certification.getVersion(), questionCount, now,
                now.plus(certification.getDurationMinutes(), ChronoUnit.MINUTES));
        attempts.save(attempt);
        persistPaper(attempt.getId(), paperFactory.create(bank, attempt.getId(), questionCount));
        return toStartResponse(attempt, certification);
    }

    @Transactional
    public ExamDtos.AttemptRunner getRunner(UUID attemptId, UUID userId) {
        ExamAttempt attempt = ownedAttempt(attemptId, userId);
        requireOpenAttempt(attempt);
        Certification certification = certifications.findById(attempt.getCertificationId())
                .orElseThrow(() -> ApiException.notFound("Certification not found."));
        ExamPaper paper = loadPaper(attempt,
                questions.findByCertificationIdOrderBySortOrderAsc(attempt.getCertificationId()));
        Map<UUID, Lesson> lessonMap = lessonsFor(paper);
        Map<UUID, LearningModule> moduleMap = modules.findAll().stream()
                .collect(Collectors.toMap(LearningModule::getId, module -> module));
        return new ExamDtos.AttemptRunner(attempt.getId(), certification.getTitle(), certification.getVersion(),
                certification.getDurationMinutes(), certification.getPassScore(), attempt.getExpiresAt(),
                paper.questions().stream()
                        .map(item -> {
                            Question question = item.question();
                            return new ExamDtos.ExamQuestion(question.getId(), question.getPrompt(),
                                    optionDtos(question, item.optionOrder()), question.getDifficulty().name(),
                                    question.getPromptZh(),
                                    learningSource(question, certification.getModuleId(), lessonMap, moduleMap));
                        })
                        .toList(), certification.getTitleZh());
    }

    @Transactional
    public ExamDtos.AttemptResult submit(UUID attemptId, UUID userId, ExamDtos.SubmitAttemptRequest request) {
        ExamAttempt attempt = ownedAttempt(attemptId, userId);
        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw ApiException.conflict("attempt_closed", "This attempt is already closed.");
        }
        Instant now = Instant.now();
        if (now.isAfter(attempt.getExpiresAt().plusSeconds(30))) {
            attempt.expire(now);
            attempts.save(attempt);
            throw ApiException.conflict("attempt_expired", "Time is up. This attempt has been expired.");
        }
        Certification certification = certifications.findById(attempt.getCertificationId())
                .orElseThrow(() -> ApiException.notFound("Certification not found."));
        ExamPaper paper = loadPaper(attempt,
                questions.findByCertificationIdOrderBySortOrderAsc(attempt.getCertificationId()));

        Map<UUID, List<String>> submitted = new HashMap<>();
        for (LearningDtos.AnswerInput answer : request.answers()) {
            submitted.put(answer.questionId(), answer.selected());
        }

        answers.deleteByAttemptId(attempt.getId());
        List<ExamDtos.ExamQuestionResult> results = new ArrayList<>();
        int correctCount = 0;
        for (ExamPaper.QuestionSelection item : paper.questions()) {
            Question question = item.question();
            List<String> selected = submitted.getOrDefault(question.getId(), List.of());
            boolean correct = gradingPolicy.isCorrect(selected, question.getCorrectOptions());
            if (correct) {
                correctCount++;
            }
            answers.save(new ExamAnswer(UUID.randomUUID(), attempt.getId(), question.getId(), selected, correct));
            results.add(new ExamDtos.ExamQuestionResult(question.getId(), question.getPrompt(),
                    optionDtos(question, item.optionOrder()),
                    selected, question.getCorrectOptions(), correct, question.getExplanation(),
                    question.getPromptZh(), question.getExplanationZh()));
        }

        int score = gradingPolicy.scorePercent(correctCount, paper.questions().size());
        boolean passed = score >= certification.getPassScore();
        attempt.submit(score, passed, now);
        attempts.save(attempt);

        ExamDtos.BadgeDto badge = null;
        if (passed) {
            badge = issueBadge(certification, userId, score, now);
        }

        return new ExamDtos.AttemptResult(attempt.getId(), certification.getCode(), certification.getVersion(),
                certification.getTitle(), score, correctCount, paper.questions().size(), passed,
                certification.getPassScore(), attempt.getSubmittedAt(), results, badge, certification.getTitleZh());
    }

    @Transactional
    public ExamDtos.AttemptResult result(UUID attemptId, UUID userId) {
        ExamAttempt attempt = ownedAttempt(attemptId, userId);
        if (attempt.getStatus() != AttemptStatus.SUBMITTED) {
            throw ApiException.conflict("attempt_open", "This attempt has not been submitted yet.");
        }
        Certification certification = certifications.findById(attempt.getCertificationId())
                .orElseThrow(() -> ApiException.notFound("Certification not found."));
        ExamPaper paper = loadPaper(attempt,
                questions.findByCertificationIdOrderBySortOrderAsc(attempt.getCertificationId()));
        Map<UUID, ExamAnswer> stored = answers.findByAttemptId(attempt.getId()).stream()
                .collect(Collectors.toMap(ExamAnswer::getQuestionId, answer -> answer));
        List<ExamDtos.ExamQuestionResult> results = new ArrayList<>();
        int correctCount = 0;
        for (ExamPaper.QuestionSelection item : paper.questions()) {
            Question question = item.question();
            ExamAnswer answer = stored.get(question.getId());
            List<String> selected = answer == null ? List.of() : answer.getSelected();
            boolean correct = answer != null && answer.isCorrect();
            if (correct) {
                correctCount++;
            }
            results.add(new ExamDtos.ExamQuestionResult(question.getId(), question.getPrompt(),
                    optionDtos(question, item.optionOrder()),
                    selected, question.getCorrectOptions(), correct, question.getExplanation(),
                    question.getPromptZh(), question.getExplanationZh()));
        }
        ExamDtos.BadgeDto badge = badges.findByUserIdAndCertificationId(userId, certification.getId())
                .map(saved -> badgeStatusService.toDto(saved, Instant.now()))
                .orElse(null);
        return new ExamDtos.AttemptResult(attempt.getId(), certification.getCode(), certification.getVersion(),
                certification.getTitle(), attempt.getScore() == null ? 0 : attempt.getScore(), correctCount,
                paper.questions().size(), Boolean.TRUE.equals(attempt.getPassed()), certification.getPassScore(),
                attempt.getSubmittedAt(), results, badge, certification.getTitleZh());
    }

    @Transactional(readOnly = true)
    public List<ExamDtos.BadgeDto> listBadges(UUID userId) {        Instant now = Instant.now();
        return badges.findByUserIdOrderByIssuedAtDesc(userId).stream()
                .map(badge -> badgeStatusService.toDto(badge, now))
                .sorted(Comparator
                        .comparing((ExamDtos.BadgeDto badge) -> !"ACTIVE".equals(badge.status()))
                        .thenComparing(ExamDtos.BadgeDto::issuedAt, Comparator.reverseOrder()))
                .toList();
    }

    private ExamDtos.BadgeDto issueBadge(Certification certification, UUID userId, int score, Instant now) {
        LearningModule module = modules.findById(certification.getModuleId()).orElse(null);
        Track track = module == null ? null : tracks.findById(module.getTrackId()).orElse(null);
        Instant expiresAt = now.atZone(ZoneOffset.UTC)
                .plusMonths(certification.getValidMonths())
                .toInstant();
        Badge badge = badges.findByUserIdAndCertificationId(userId, certification.getId())
                .map(existing -> {
                    existing.renew(score, now, expiresAt);
                    return existing;
                })
                .orElseGet(() -> new Badge(UUID.randomUUID(), userId, certification.getId(), certification.getCode(),
                        certification.getTitle(), certification.getVersion(),
                        module == null ? null : module.getTitle(), track == null ? null : track.getCode(),
                        score, now, expiresAt));
        Badge saved = badges.save(badge);
        return badgeStatusService.toDto(saved, now);
    }

    private void ensureEligible(Certification certification, UUID userId) {
        List<Lesson> moduleLessons = requiredLessons(certification,
                lessons.findByModuleIdOrderBySortOrderAsc(certification.getModuleId()));
        Map<UUID, LessonProgress> progressByLesson = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(LessonProgress::getLessonId, item -> item));
        if (moduleLessons.isEmpty()) {
            throw ApiException.conflict("prerequisites_incomplete", "This module has no lessons yet.");
        }
        for (Lesson lesson : moduleLessons) {
            LessonProgress progress = progressByLesson.get(lesson.getId());
            if (progress == null || progress.getStatus() != ProgressStatus.COMPLETED) {
                throw ApiException.conflict("prerequisites_incomplete", "Complete every lesson and knowledge check "
                        + "in the module up to the " + levelLabel(certification.getLevel()) + " level first.");
            }
        }
        Instant now = Instant.now();
        badges.findByUserIdAndCertificationId(userId, certification.getId())
                .filter(badge -> badgeStatusService.statusOf(badge, now) == BadgeStatus.ACTIVE)
                .ifPresent(badge -> {
                    throw ApiException.conflict("already_certified",
                            "You already hold an active badge for this certification.");
                });
    }

    private ExamDtos.CertificationCard toCard(Certification certification,
                                              Map<UUID, LearningModule> moduleMap,
                                              Map<UUID, Track> trackMap,
                                              Map<UUID, List<Lesson>> lessonsByModule,
                                              Map<UUID, LessonProgress> progressByLesson,
                                              Map<UUID, Badge> badgesByCert,
                                              List<ExamAttempt> userAttempts,
                                              Instant now) {
        LearningModule module = moduleMap.get(certification.getModuleId());
        Track track = module == null ? null : trackMap.get(module.getTrackId());
        List<Lesson> moduleLessons = requiredLessons(certification,
                lessonsByModule.getOrDefault(certification.getModuleId(), List.of()));
        boolean allCompleted = !moduleLessons.isEmpty() && moduleLessons.stream().allMatch(lesson -> {
            LessonProgress progress = progressByLesson.get(lesson.getId());
            return progress != null && progress.getStatus() == ProgressStatus.COMPLETED;
        });

        Badge badge = badgesByCert.get(certification.getId());
        BadgeStatus badgeStatus = badge == null ? null : badgeStatusService.statusOf(badge, now);
        boolean passed = badgeStatus == BadgeStatus.ACTIVE;
        boolean expired = badgeStatus == BadgeStatus.EXPIRED;
        boolean superseded = badgeStatus == BadgeStatus.SUPERSEDED;

        Optional<ExamAttempt> openAttempt = userAttempts.stream()
                .filter(attempt -> attempt.getCertificationId().equals(certification.getId()))
                .filter(attempt -> attempt.getStatus() == AttemptStatus.IN_PROGRESS)
                .filter(attempt -> attempt.getExpiresAt().isAfter(now))
                .findFirst();

        Integer bestScore = userAttempts.stream()
                .filter(attempt -> attempt.getCertificationId().equals(certification.getId()))
                .map(ExamAttempt::getScore)
                .filter(score -> score != null)
                .max(Integer::compareTo)
                .orElse(null);

        boolean active = certification.getLifecycleStatus() == ContentStatus.ACTIVE;
        String reason = null;
        if (!active) {
            reason = "This version is no longer active.";
        } else if (!allCompleted) {
            reason = "Complete all " + levelLabel(certification.getLevel())
                    + "-level lessons and knowledge checks in the module to unlock the exam.";
        } else if (passed) {
            reason = "You already hold an active badge for this version.";
        }
        boolean eligible = reason == null;

        ExamDtos.UserCertState userState = new ExamDtos.UserCertState(eligible, reason, passed, expired, superseded,
                bestScore, badge == null ? null : badge.getExpiresAt(),
                openAttempt.map(ExamAttempt::getId).orElse(null));

        return new ExamDtos.CertificationCard(certification.getId(), certification.getCode(),
                certification.getVersion(), certification.getTitle(), certification.getDescription(),
                module == null ? "Module" : module.getTitle(), module == null ? null : module.getId().toString(),
                track == null ? null : track.getCode(), track == null ? null : track.getName(),
                track == null ? null : track.getAccent(), certification.getPassScore(),
                certification.getQuestionCount(), certification.getDurationMinutes(), certification.getValidMonths(),
                certification.getLifecycleStatus().name(), certification.getLevel(), userState,
                certification.getTitleZh(),
                certification.getDescriptionZh(), module == null ? null : module.getTitleZh(),
                track == null ? null : track.getNameZh());
    }

    /**
     * A level-scoped certification only requires lessons up to (and including) its own level.
     * Certifications without a level keep requiring the whole module.
     */
    private static List<Lesson> requiredLessons(Certification certification, List<Lesson> moduleLessons) {
        String level = certification.getLevel();
        if (level == null || level.isBlank()) {
            return moduleLessons;
        }
        int ceiling = levelOrdinal(level);
        List<Lesson> scoped = moduleLessons.stream()
                .filter(lesson -> levelOrdinal(lesson.getLevel()) <= ceiling)
                .toList();
        return scoped.isEmpty() ? moduleLessons : scoped;
    }

    private static int levelOrdinal(String level) {
        if (level == null) {
            return 2;
        }
        return switch (level.toUpperCase()) {
            case "FOUNDATION" -> 0;
            case "INTERMEDIATE" -> 1;
            default -> 2;
        };
    }

    private static String levelLabel(String level) {
        if (level == null || level.isBlank()) {
            return "required";
        }
        return switch (level.toUpperCase()) {
            case "FOUNDATION" -> "Foundation";
            case "INTERMEDIATE" -> "Intermediate";
            default -> "Advanced";
        };
    }

    private static ExamDtos.StartAttemptResponse toStartResponse(ExamAttempt attempt, Certification certification) {
        return new ExamDtos.StartAttemptResponse(attempt.getId(), certification.getTitle(),
                certification.getVersion(), attempt.getStartedAt(), attempt.getExpiresAt(),
                attempt.getQuestionCount(), certification.getDurationMinutes());
    }

    private ExamAttempt ownedAttempt(UUID attemptId, UUID userId) {
        return attempts.findByIdAndUserId(attemptId, userId)
                .orElseThrow(() -> ApiException.notFound("Exam attempt not found."));
    }

    private static List<LearningDtos.Option> optionDtos(Question question, List<String> optionOrder) {
        Map<String, com.treasury.knowledge.catalog.AnswerOption> byId = new HashMap<>();
        for (com.treasury.knowledge.catalog.AnswerOption option : question.getOptions()) {
            byId.put(option.id(), option);
        }
        List<String> order = optionOrder == null || optionOrder.isEmpty()
                ? question.getOptions().stream().map(com.treasury.knowledge.catalog.AnswerOption::id).toList()
                : optionOrder;
        List<LearningDtos.Option> ordered = new ArrayList<>();
        List<String> included = new ArrayList<>();
        for (String id : order) {
            com.treasury.knowledge.catalog.AnswerOption option = byId.get(id);
            if (option != null && !included.contains(id)) {
                included.add(id);
                ordered.add(new LearningDtos.Option(option.id(), option.text(), textZh(question, option)));
            }
        }
        for (com.treasury.knowledge.catalog.AnswerOption option : question.getOptions()) {
            if (!included.contains(option.id())) {
                ordered.add(new LearningDtos.Option(option.id(), option.text(), textZh(question, option)));
            }
        }
        return ordered;
    }

    private static String textZh(Question question, com.treasury.knowledge.catalog.AnswerOption option) {
        if (question.getOptionsZh() == null) {
            return null;
        }
        return question.getOptionsZh().stream()
                .filter(translated -> translated.id().equals(option.id()))
                .map(com.treasury.knowledge.catalog.AnswerOption::text)
                .findFirst()
                .orElse(null);
    }

    private void persistPaper(UUID attemptId, ExamPaper paper) {
        List<ExamAttemptQuestion> rows = new ArrayList<>();
        int position = 0;
        for (ExamPaper.QuestionSelection item : paper.questions()) {
            rows.add(new ExamAttemptQuestion(UUID.randomUUID(), attemptId, item.question().getId(), ++position,
                    item.optionOrder()));
        }
        attemptQuestions.saveAll(rows);
    }

    private ExamPaper loadPaper(ExamAttempt attempt, List<Question> bank) {
        List<ExamAttemptQuestion> rows = attemptQuestions.findByAttemptIdOrderByPositionAsc(attempt.getId());
        if (rows.isEmpty()) {
            int count = Math.min(Math.max(1, attempt.getQuestionCount()), bank.size());
            ExamPaper paper = paperFactory.create(bank, attempt.getId(), count);
            persistPaper(attempt.getId(), paper);
            return paper;
        }
        Map<UUID, Question> byId = questions.findAllById(
                        rows.stream().map(ExamAttemptQuestion::getQuestionId).toList())
                .stream()
                .collect(Collectors.toMap(Question::getId, question -> question));
        List<ExamPaper.QuestionSelection> selections = new ArrayList<>();
        for (ExamAttemptQuestion row : rows) {
            Question question = byId.get(row.getQuestionId());
            if (question != null) {
                selections.add(new ExamPaper.QuestionSelection(question, row.getOptionOrder()));
            }
        }
        return new ExamPaper(selections);
    }

    private Map<UUID, Lesson> lessonsFor(ExamPaper paper) {
        List<UUID> ids = paper.questions().stream()
                .map(item -> item.question().getSourceLessonId())
                .filter(id -> id != null)
                .distinct()
                .toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return lessons.findAllById(ids).stream()
                .collect(Collectors.toMap(Lesson::getId, lesson -> lesson));
    }

    private static ExamDtos.LearningSource learningSource(Question question, UUID fallbackModuleId,
                                                          Map<UUID, Lesson> lessonMap,
                                                          Map<UUID, LearningModule> moduleMap) {
        Lesson lesson = question.getSourceLessonId() == null ? null : lessonMap.get(question.getSourceLessonId());
        UUID moduleId = lesson == null ? fallbackModuleId : lesson.getModuleId();
        LearningModule module = moduleId == null ? null : moduleMap.get(moduleId);
        return new ExamDtos.LearningSource(
                lesson == null ? null : lesson.getId(),
                lesson == null ? null : lesson.getTitle(),
                lesson == null ? null : lesson.getTitleZh(),
                module == null ? null : module.getId(),
                module == null ? null : module.getTitle(),
                module == null ? null : module.getTitleZh());
    }

    private void requireOpenAttempt(ExamAttempt attempt) {
        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw ApiException.conflict("attempt_closed", "This attempt is already closed.");
        }
        Instant now = Instant.now();
        if (now.isAfter(attempt.getExpiresAt())) {
            attempt.expire(now);
            attempts.save(attempt);
            throw ApiException.conflict("attempt_expired", "Time is up. Start a new attempt.");
        }
    }
}
