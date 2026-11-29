package com.treasury.knowledge.learning;

import com.treasury.knowledge.catalog.CatalogDtos;
import com.treasury.knowledge.catalog.CatalogService;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.catalog.LearningModule;
import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionRepository;
import com.treasury.knowledge.catalog.Track;
import com.treasury.knowledge.catalog.TrackRepository;
import com.treasury.knowledge.certification.Badge;
import com.treasury.knowledge.certification.BadgeRepository;
import com.treasury.knowledge.certification.BadgeStatus;
import com.treasury.knowledge.certification.BadgeStatusService;
import com.treasury.knowledge.certification.ExamDtos;
import com.treasury.knowledge.certification.ExamService;
import com.treasury.knowledge.common.ApiException;
import com.treasury.knowledge.common.CurrentUser;
import com.treasury.knowledge.common.GradingPolicy;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.LessonProgressRepository;
import com.treasury.knowledge.progress.ProgressStatus;
import com.treasury.knowledge.user.User;
import com.treasury.knowledge.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class LearningService {

    private final LessonRepository lessons;
    private final ModuleRepository modules;
    private final TrackRepository tracks;
    private final QuestionRepository questions;
    private final LessonProgressRepository progressRepository;
    private final UserRepository users;
    private final BadgeRepository badges;
    private final BadgeStatusService badgeStatusService;
    private final ExamService examService;
    private final GradingPolicy gradingPolicy;

    public LearningService(LessonRepository lessons, ModuleRepository modules, TrackRepository tracks,
                           QuestionRepository questions, LessonProgressRepository progressRepository,
                           UserRepository users, BadgeRepository badges, BadgeStatusService badgeStatusService,
                           ExamService examService, GradingPolicy gradingPolicy) {
        this.lessons = lessons;
        this.modules = modules;
        this.tracks = tracks;
        this.questions = questions;
        this.progressRepository = progressRepository;
        this.users = users;
        this.badges = badges;
        this.badgeStatusService = badgeStatusService;
        this.examService = examService;
        this.gradingPolicy = gradingPolicy;
    }

    @Transactional(readOnly = true)
    public LearningDtos.LessonDetail getLesson(UUID lessonId, UUID userId) {
        Lesson lesson = lessons.findById(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found."));
        LearningModule module = modules.findById(lesson.getModuleId())
                .orElseThrow(() -> ApiException.notFound("Module not found."));
        Track track = tracks.findById(module.getTrackId())
                .orElseThrow(() -> ApiException.notFound("Track not found."));
        if (lesson.getStatus() != ContentStatus.ACTIVE || module.getStatus() != ContentStatus.ACTIVE
                || track.getStatus() != ContentStatus.ACTIVE) {
            throw ApiException.notFound("Lesson not found.");
        }
        List<Lesson> moduleLessons = lessons.findByModuleIdOrderBySortOrderAsc(module.getId()).stream()
                .filter(item -> item.getStatus() == ContentStatus.ACTIVE)
                .toList();
        int index = 0;
        UUID previous = null;
        UUID next = null;
        for (int i = 0; i < moduleLessons.size(); i++) {
            if (moduleLessons.get(i).getId().equals(lesson.getId())) {
                index = i;
                previous = i > 0 ? moduleLessons.get(i - 1).getId() : null;
                next = i < moduleLessons.size() - 1 ? moduleLessons.get(i + 1).getId() : null;
                break;
            }
        }

        LessonProgress progress = progressRepository.findByUserIdAndLessonId(userId, lessonId).orElse(null);
        List<Question> practiceQuestions = questions.findByLessonIdOrderBySortOrderAsc(lessonId);

        CatalogDtos.VideoDto video = null;
        if (lesson.getVideoUrl() != null && !lesson.getVideoUrl().isBlank()) {
            video = new CatalogDtos.VideoDto(lesson.getVideoTitle(), lesson.getVideoUrl(), lesson.getVideoSpeaker(),
                    null, lesson.getVideoSummary(), lesson.getVideoTitleZh(), lesson.getVideoSummaryZh());
        }

        return new LearningDtos.LessonDetail(
                lesson.getId(), module.getId(), module.getTitle(), module.getCode(), track.getCode(), track.getName(),
                track.getAccent(), lesson.getTitle(), lesson.getSubtitle(), lesson.getContentMd(), video,
                lesson.getKeyTakeaways(), lesson.getEstimatedMinutes(),
                lesson.getLevel(),
                progress == null ? "NOT_STARTED" : progress.getStatus().name(),
                progress == null ? 0 : progress.getPracticeScore(),
                progress == null ? 0 : progress.getPracticeTotal(),
                practiceQuestions.stream()
                        .map(question -> new LearningDtos.PracticeQuestion(question.getId(), question.getPrompt(),
                                question.getOptions().stream()
                                        .map(option -> new LearningDtos.Option(option.id(), option.text(),
                                                textZh(question, option)))
                                        .toList(),
                                question.getDifficulty().name(), question.getPromptZh()))
                        .toList(),
                index + 1, moduleLessons.size(), previous, next,
                module.getTitleZh(), track.getNameZh(), lesson.getTitleZh(), lesson.getSubtitleZh(),
                lesson.getContentMdZh(), lesson.getKeyTakeawaysZh()
        );
    }

    @Transactional
    public LearningDtos.PracticeCheckResponse checkPractice(UUID lessonId, UUID userId,
                                                            LearningDtos.PracticeCheckRequest request) {
        requirePublishedLesson(lessonId);
        List<Question> lessonQuestions = questions.findByLessonIdOrderBySortOrderAsc(lessonId);
        if (lessonQuestions.isEmpty()) {
            throw ApiException.badRequest("This lesson does not have a knowledge check yet.");
        }
        Map<UUID, List<String>> submitted = new LinkedHashMap<>();
        for (LearningDtos.AnswerInput answer : request.answers()) {
            submitted.put(answer.questionId(), answer.selected());
        }

        List<LearningDtos.QuestionFeedback> results = new ArrayList<>();
        int correctCount = 0;
        for (Question question : lessonQuestions) {
            List<String> selected = submitted.getOrDefault(question.getId(), List.of());
            boolean correct = gradingPolicy.isCorrect(selected, question.getCorrectOptions());
            if (correct) {
                correctCount++;
            }
            results.add(new LearningDtos.QuestionFeedback(question.getId(), correct,
                    question.getCorrectOptions(), question.getExplanation(), question.getExplanationZh()));
        }

        Instant now = Instant.now();
        LessonProgress progress = progressRepository.findByUserIdAndLessonId(userId, lessonId)
                .orElseGet(() -> new LessonProgress(UUID.randomUUID(), userId, lessonId,
                        ProgressStatus.IN_PROGRESS, 0, 0, null, now));
        progress.recordPractice(correctCount, lessonQuestions.size(), now);
        progressRepository.save(progress);

        return new LearningDtos.PracticeCheckResponse(correctCount, lessonQuestions.size(),
                correctCount == lessonQuestions.size(), results);
    }

    @Transactional
    public LearningDtos.ProgressCheckResponse completeLesson(UUID lessonId, UUID userId) {
        Lesson lesson = requirePublishedLesson(lessonId);
        long practiceCount = questions.findByLessonIdOrderBySortOrderAsc(lessonId).size();
        LessonProgress progress = progressRepository.findByUserIdAndLessonId(userId, lessonId).orElse(null);
        if (practiceCount > 0) {
            if (progress == null || progress.getPracticeTotal() < practiceCount
                    || progress.getPracticeScore() < progress.getPracticeTotal()) {
                throw ApiException.conflict("practice_incomplete",
                        "Pass every knowledge check question before completing this lesson.");
            }
        }
        Instant now = Instant.now();
        if (progress == null) {
            progress = new LessonProgress(UUID.randomUUID(), userId, lesson.getId(),
                    ProgressStatus.COMPLETED, 0, 0, now, now);
        } else {
            progress.complete(now);
        }
        LessonProgress saved = progressRepository.save(progress);
        return new LearningDtos.ProgressCheckResponse(saved.getStatus().name(), saved.getPracticeScore(),
                saved.getPracticeTotal(), saved.getCompletedAt());
    }

    @Transactional(readOnly = true)
    public LearningDtos.Overview overview(UUID userId) {
        User user = users.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        List<Track> allTracks = tracks.findAllByOrderBySortOrderAsc().stream()
                .filter(track -> track.getStatus() == ContentStatus.ACTIVE)
                .toList();
        Map<UUID, Track> activeTracks = allTracks.stream()
                .collect(Collectors.toMap(Track::getId, item -> item));
        List<LearningModule> allModules = modules.findAllByOrderBySortOrderAsc().stream()
                .filter(module -> module.getStatus() == ContentStatus.ACTIVE
                        && activeTracks.containsKey(module.getTrackId()))
                .toList();
        Map<UUID, LearningModule> activeModules = allModules.stream()
                .collect(Collectors.toMap(LearningModule::getId, item -> item));
        List<Lesson> allLessons = lessons.findAllByOrderByModuleIdAscSortOrderAsc().stream()
                .filter(lesson -> lesson.getStatus() == ContentStatus.ACTIVE
                        && activeModules.containsKey(lesson.getModuleId()))
                .toList();
        Map<UUID, LessonProgress> progressByLesson = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(LessonProgress::getLessonId, item -> item, (a, b) -> a));
        Map<UUID, LearningModule> modulesById = allModules.stream()
                .collect(Collectors.toMap(LearningModule::getId, item -> item));
        Map<UUID, Track> tracksById = allTracks.stream()
                .collect(Collectors.toMap(Track::getId, item -> item));
        java.util.Set<UUID> publishedLessonIds = allLessons.stream()
                .map(Lesson::getId)
                .collect(Collectors.toSet());

        int completed = (int) progressByLesson.entrySet().stream()
                .filter(entry -> publishedLessonIds.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .filter(item -> item.getStatus() == ProgressStatus.COMPLETED)
                .count();

        Instant now = Instant.now();
        List<Badge> userBadges = badges.findByUserIdOrderByIssuedAtDesc(userId);
        List<ExamDtos.BadgeDto> badgeDtos = userBadges.stream()
                .map(badge -> badgeStatusService.toDto(badge, now))
                .sorted(Comparator
                        .comparing((ExamDtos.BadgeDto badge) -> !"ACTIVE".equals(badge.status()))
                        .thenComparing(ExamDtos.BadgeDto::issuedAt, Comparator.reverseOrder()))
                .toList();
        int activeBadges = (int) badgeDtos.stream().filter(badge -> "ACTIVE".equals(badge.status())).count();

        List<LearningDtos.ExpiringBadge> expiringSoon = userBadges.stream()
                .filter(badge -> badgeStatusService.statusOf(badge, now) == BadgeStatus.ACTIVE)
                .filter(badge -> badge.getExpiresAt().isBefore(now.plus(60, ChronoUnit.DAYS)))
                .sorted(Comparator.comparing(Badge::getExpiresAt))
                .map(badge -> new LearningDtos.ExpiringBadge(badge.getCertificationTitle(),
                        badge.getCertificationVersion(), badge.getExpiresAt(),
                        BadgeStatusService.daysLeft(badge.getExpiresAt(), now),
                        badgeStatusService.toDto(badge, now).certificationTitleZh()))
                .toList();

        List<ExamDtos.CertificationCard> certificationCards = examService.listCertifications(userId);
        int available = (int) certificationCards.stream()
                .filter(card -> card.userState().eligible())
                .count();

        List<Lesson> ordered = new ArrayList<>(allLessons);
        ordered.sort(Comparator
                .comparing((Lesson lesson) -> trackOrder(tracksById, modulesById, lesson))
                .thenComparing(lesson -> moduleOrder(modulesById, lesson))
                .thenComparing(Lesson::getSortOrder));

        List<LearningDtos.ContinueItem> continueLearning = new ArrayList<>();
        for (Lesson lesson : ordered) {
            LessonProgress item = progressByLesson.get(lesson.getId());
            if (item != null && item.getStatus() == ProgressStatus.COMPLETED) {
                continue;
            }
            LearningModule module = modulesById.get(lesson.getModuleId());
            Track track = tracksById.get(module.getTrackId());
            int moduleCompleted = 0;
            int moduleTotal = 0;
            for (Lesson sibling : allLessons) {
                if (!sibling.getModuleId().equals(module.getId())) {
                    continue;
                }
                moduleTotal++;
                LessonProgress siblingProgress = progressByLesson.get(sibling.getId());
                if (siblingProgress != null && siblingProgress.getStatus() == ProgressStatus.COMPLETED) {
                    moduleCompleted++;
                }
            }
            continueLearning.add(new LearningDtos.ContinueItem(lesson.getId(), lesson.getTitle(), module.getId(),
                    module.getTitle(), track.getCode(), track.getName(), track.getAccent(),
                    CatalogService.percent(moduleCompleted, moduleTotal),
                    item == null ? "NOT_STARTED" : item.getStatus().name(),
                    lesson.getTitleZh(), module.getTitleZh()));
            if (continueLearning.size() == 3) {
                break;
            }
        }

        Map<UUID, Lesson> lessonsById = allLessons.stream()
                .collect(Collectors.toMap(Lesson::getId, lesson -> lesson));
        int modulesStarted = (int) progressByLesson.keySet().stream()
                .map(lessonsById::get)
                .filter(java.util.Objects::nonNull)
                .map(Lesson::getModuleId)
                .distinct()
                .count();

        LearningDtos.OverviewStats stats = new LearningDtos.OverviewStats(completed, allLessons.size(),
                activeBadges, modulesStarted, available);
        return new LearningDtos.Overview(com.treasury.knowledge.auth.UserDto.from(user), stats,
                continueLearning, badgeDtos, expiringSoon, certificationCards);
    }

    private Lesson requirePublishedLesson(UUID lessonId) {
        Lesson lesson = lessons.findById(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found."));
        LearningModule module = modules.findById(lesson.getModuleId())
                .orElseThrow(() -> ApiException.notFound("Lesson not found."));
        Track track = tracks.findById(module.getTrackId())
                .orElseThrow(() -> ApiException.notFound("Lesson not found."));
        if (lesson.getStatus() != ContentStatus.ACTIVE || module.getStatus() != ContentStatus.ACTIVE
                || track.getStatus() != ContentStatus.ACTIVE) {
            throw ApiException.notFound("Lesson not found.");
        }
        return lesson;
    }

    private static int trackOrder(Map<UUID, Track> tracksById, Map<UUID, LearningModule> modulesById, Lesson lesson) {
        LearningModule module = modulesById.get(lesson.getModuleId());
        Track track = module == null ? null : tracksById.get(module.getTrackId());
        return track == null ? Integer.MAX_VALUE : track.getSortOrder();
    }

    private static int moduleOrder(Map<UUID, LearningModule> modulesById, Lesson lesson) {
        LearningModule module = modulesById.get(lesson.getModuleId());
        return module == null ? Integer.MAX_VALUE : module.getSortOrder();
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
}
