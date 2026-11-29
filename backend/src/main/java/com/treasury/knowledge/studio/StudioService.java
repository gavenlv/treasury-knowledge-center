package com.treasury.knowledge.studio;

import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.catalog.Difficulty;
import com.treasury.knowledge.catalog.LearningModule;
import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionRepository;
import com.treasury.knowledge.catalog.QuestionScope;
import com.treasury.knowledge.catalog.Track;
import com.treasury.knowledge.catalog.TrackRepository;
import com.treasury.knowledge.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Back-office editing and publishing. Unlike the learner-facing services this view deliberately
 * returns drafts and retired content as well.
 */
@Service
public class StudioService {

    private final TrackRepository tracks;
    private final ModuleRepository modules;
    private final LessonRepository lessons;
    private final CertificationRepository certifications;
    private final QuestionRepository questions;

    public StudioService(TrackRepository tracks, ModuleRepository modules, LessonRepository lessons,
                         CertificationRepository certifications, QuestionRepository questions) {
        this.tracks = tracks;
        this.modules = modules;
        this.lessons = lessons;
        this.certifications = certifications;
        this.questions = questions;
    }

    @Transactional(readOnly = true)
    public StudioDtos.ContentResponse content() {
        List<Track> trackList = tracks.findAllByOrderBySortOrderAsc();
        List<LearningModule> moduleList = modules.findAllByOrderBySortOrderAsc();
        List<Lesson> lessonList = lessons.findAllByOrderByModuleIdAscSortOrderAsc();
        Map<UUID, List<Lesson>> lessonsByModule = lessonList.stream()
                .collect(Collectors.groupingBy(Lesson::getModuleId));
        Map<UUID, List<LearningModule>> modulesByTrack = moduleList.stream()
                .collect(Collectors.groupingBy(LearningModule::getTrackId));
        Map<UUID, LearningModule> moduleById = moduleList.stream()
                .collect(Collectors.toMap(LearningModule::getId, Function.identity()));
        Map<UUID, Long> bankSizes = questions.findAll().stream()
                .filter(question -> question.getCertificationId() != null)
                .collect(Collectors.groupingBy(Question::getCertificationId, Collectors.counting()));

        List<StudioDtos.TrackNode> trackNodes = trackList.stream()
                .map(track -> toTrackNode(track, modulesByTrack.getOrDefault(track.getId(), List.of()),
                        lessonsByModule))
                .toList();
        List<StudioDtos.CertificationNode> certificationNodes = certifications.findAllByOrderBySortOrderAsc()
                .stream()
                .map(certification -> toCertificationNode(certification, moduleById.get(certification.getModuleId()),
                        bankSizes.getOrDefault(certification.getId(), 0L).intValue()))
                .toList();
        return new StudioDtos.ContentResponse(trackNodes, certificationNodes);
    }

    @Transactional
    public StudioDtos.TrackNode createTrack(StudioDtos.TrackRequest request) {
        if (blank(request.code()) || blank(request.name())) {
            throw ApiException.badRequest("A track needs a code and a name.");
        }
        String code = request.code().trim();
        tracks.findByCode(code).ifPresent(existing -> {
            throw ApiException.conflict("duplicate_code", "A track with this code already exists.");
        });
        int sortOrder = request.sortOrder() == null ? nextTrackOrder() : request.sortOrder();
        Track track = new Track(UUID.randomUUID(), code, request.name().trim(), request.tagline(),
                request.description(), request.accent(), request.icon(), sortOrder, ContentStatus.DRAFT);
        track.setNameZh(request.nameZh());
        track.setTaglineZh(request.taglineZh());
        track.setDescriptionZh(request.descriptionZh());
        tracks.save(track);
        return toTrackNode(track, List.of(), Map.of());
    }

    @Transactional
    public StudioDtos.TrackNode updateTrack(UUID id, StudioDtos.TrackRequest request) {
        Track track = requireTrack(id);
        if (request.name() != null) {
            track.setName(request.name());
        }
        if (request.nameZh() != null) {
            track.setNameZh(request.nameZh());
        }
        if (request.tagline() != null) {
            track.setTagline(request.tagline());
        }
        if (request.taglineZh() != null) {
            track.setTaglineZh(request.taglineZh());
        }
        if (request.description() != null) {
            track.setDescription(request.description());
        }
        if (request.descriptionZh() != null) {
            track.setDescriptionZh(request.descriptionZh());
        }
        if (request.accent() != null) {
            track.setAccent(request.accent());
        }
        if (request.icon() != null) {
            track.setIcon(request.icon());
        }
        if (request.sortOrder() != null) {
            track.setSortOrder(request.sortOrder());
        }
        tracks.save(track);
        List<LearningModule> moduleList = modules.findByTrackIdOrderBySortOrderAsc(track.getId());
        Map<UUID, List<Lesson>> lessonsByModule = lessons.findAllByOrderByModuleIdAscSortOrderAsc().stream()
                .collect(Collectors.groupingBy(Lesson::getModuleId));
        return toTrackNode(track, moduleList, lessonsByModule);
    }

    @Transactional
    public StudioDtos.ModuleNode createModule(UUID trackId, StudioDtos.ModuleRequest request) {
        Track track = requireTrack(trackId);
        if (blank(request.code()) || blank(request.title())) {
            throw ApiException.badRequest("A module needs a code and a title.");
        }
        String code = request.code().trim();
        modules.findByCode(code).ifPresent(existing -> {
            throw ApiException.conflict("duplicate_code", "A module with this code already exists.");
        });
        int sortOrder = request.sortOrder() == null ? nextModuleOrder(track.getId()) : request.sortOrder();
        LearningModule module = new LearningModule(UUID.randomUUID(), track.getId(), code, request.title().trim(),
                request.summary(), request.description(), value(request.level(), "Foundation"),
                value(request.estimatedMinutes(), 20), sortOrder, ContentStatus.DRAFT,
                safeList(request.outcomes()), List.of(), Instant.now());
        module.setTitleZh(request.titleZh());
        module.setSummaryZh(request.summaryZh());
        module.setDescriptionZh(request.descriptionZh());
        module.setOutcomesZh(request.outcomesZh());
        modules.save(module);
        return toModuleNode(module, List.of());
    }

    @Transactional
    public StudioDtos.ModuleNode updateModule(UUID id, StudioDtos.ModuleRequest request) {
        LearningModule module = requireModule(id);
        if (request.title() != null) {
            module.setTitle(request.title());
        }
        if (request.titleZh() != null) {
            module.setTitleZh(request.titleZh());
        }
        if (request.summary() != null) {
            module.setSummary(request.summary());
        }
        if (request.summaryZh() != null) {
            module.setSummaryZh(request.summaryZh());
        }
        if (request.description() != null) {
            module.setDescription(request.description());
        }
        if (request.descriptionZh() != null) {
            module.setDescriptionZh(request.descriptionZh());
        }
        if (request.level() != null) {
            module.setLevel(request.level());
        }
        if (request.estimatedMinutes() != null) {
            module.setEstimatedMinutes(request.estimatedMinutes());
        }
        if (request.sortOrder() != null) {
            module.setSortOrder(request.sortOrder());
        }
        if (request.outcomes() != null) {
            module.setOutcomes(request.outcomes());
        }
        if (request.outcomesZh() != null) {
            module.setOutcomesZh(request.outcomesZh());
        }
        modules.save(module);
        return toModuleNode(module, lessons.findByModuleIdOrderBySortOrderAsc(module.getId()));
    }

    @Transactional
    public StudioDtos.LessonNode createLesson(UUID moduleId, StudioDtos.LessonRequest request) {
        LearningModule module = requireModule(moduleId);
        if (blank(request.title())) {
            throw ApiException.badRequest("A lesson needs a title.");
        }
        int sortOrder = request.sortOrder() == null ? nextLessonOrder(module.getId()) : request.sortOrder();
        Lesson lesson = new Lesson(UUID.randomUUID(), module.getId(), request.title().trim(), request.subtitle(),
                value(request.contentMd(), ""), request.videoTitle(), request.videoUrl(), request.videoSpeaker(),
                request.videoSummary(), request.keyTakeaways(), value(request.estimatedMinutes(), 15), sortOrder);
        lesson.setStatus(ContentStatus.DRAFT);
        lesson.setTitleZh(request.titleZh());
        lesson.setSubtitleZh(request.subtitleZh());
        lesson.setContentMdZh(request.contentMdZh());
        lesson.setKeyTakeawaysZh(request.keyTakeawaysZh());
        lesson.setVideoTitleZh(request.videoTitleZh());
        lesson.setVideoSummaryZh(request.videoSummaryZh());
        lesson.setLevel(value(request.level(), "Foundation"));
        lessons.save(lesson);
        return toLessonNode(lesson);
    }

    @Transactional
    public StudioDtos.LessonNode updateLesson(UUID id, StudioDtos.LessonRequest request) {
        Lesson lesson = requireLesson(id);
        if (request.title() != null) {
            lesson.setTitle(request.title());
        }
        if (request.titleZh() != null) {
            lesson.setTitleZh(request.titleZh());
        }
        if (request.subtitle() != null) {
            lesson.setSubtitle(request.subtitle());
        }
        if (request.subtitleZh() != null) {
            lesson.setSubtitleZh(request.subtitleZh());
        }
        if (request.contentMd() != null) {
            lesson.setContentMd(request.contentMd());
        }
        if (request.contentMdZh() != null) {
            lesson.setContentMdZh(request.contentMdZh());
        }
        if (request.level() != null) {
            lesson.setLevel(request.level());
        }
        if (request.estimatedMinutes() != null) {
            lesson.setEstimatedMinutes(request.estimatedMinutes());
        }
        if (request.sortOrder() != null) {
            lesson.setSortOrder(request.sortOrder());
        }
        if (request.keyTakeaways() != null) {
            lesson.setKeyTakeaways(request.keyTakeaways());
        }
        if (request.keyTakeawaysZh() != null) {
            lesson.setKeyTakeawaysZh(request.keyTakeawaysZh());
        }
        if (request.videoTitle() != null) {
            lesson.setVideoTitle(request.videoTitle());
        }
        if (request.videoUrl() != null) {
            lesson.setVideoUrl(request.videoUrl());
        }
        if (request.videoSpeaker() != null) {
            lesson.setVideoSpeaker(request.videoSpeaker());
        }
        if (request.videoSummary() != null) {
            lesson.setVideoSummary(request.videoSummary());
        }
        if (request.videoTitleZh() != null) {
            lesson.setVideoTitleZh(request.videoTitleZh());
        }
        if (request.videoSummaryZh() != null) {
            lesson.setVideoSummaryZh(request.videoSummaryZh());
        }
        lessons.save(lesson);
        return toLessonNode(lesson);
    }

    @Transactional
    public StudioDtos.CertificationNode createCertification(StudioDtos.CertificationRequest request) {
        if (blank(request.code()) || blank(request.version()) || blank(request.title())
                || request.moduleId() == null) {
            throw ApiException.badRequest("A certification needs a code, version, title and module.");
        }
        LearningModule module = requireModule(request.moduleId());
        String code = request.code().trim();
        String version = request.version().trim();
        certifications.findByCodeAndVersion(code, version).ifPresent(existing -> {
            throw ApiException.conflict("duplicate_code", "This certification version already exists.");
        });
        int sortOrder = request.sortOrder() == null ? nextCertificationOrder() : request.sortOrder();
        Certification certification = new Certification(UUID.randomUUID(), code, version, request.title().trim(),
                request.description(), module.getId(), value(request.passScore(), 80),
                value(request.questionCount(), 10), value(request.durationMinutes(), 25),
                value(request.validMonths(), 12), ContentStatus.DRAFT, LocalDate.now(), null, sortOrder);
        certification.setTitleZh(request.titleZh());
        certification.setDescriptionZh(request.descriptionZh());
        certification.setLevel(request.level());
        certifications.save(certification);
        return toCertificationNode(certification, module, 0);
    }

    @Transactional
    public StudioDtos.CertificationNode updateCertification(UUID id, StudioDtos.CertificationRequest request) {
        Certification certification = requireCertification(id);
        LearningModule module = certification.getModuleId() == null
                ? null
                : modules.findById(certification.getModuleId()).orElse(null);
        if (request.title() != null) {
            certification.setTitle(request.title());
        }
        if (request.titleZh() != null) {
            certification.setTitleZh(request.titleZh());
        }
        if (request.description() != null) {
            certification.setDescription(request.description());
        }
        if (request.descriptionZh() != null) {
            certification.setDescriptionZh(request.descriptionZh());
        }
        if (request.moduleId() != null) {
            module = requireModule(request.moduleId());
            certification.setModuleId(module.getId());
        }
        if (request.passScore() != null) {
            certification.setPassScore(request.passScore());
        }
        if (request.questionCount() != null) {
            certification.setQuestionCount(request.questionCount());
        }
        if (request.durationMinutes() != null) {
            certification.setDurationMinutes(request.durationMinutes());
        }
        if (request.validMonths() != null) {
            certification.setValidMonths(request.validMonths());
        }
        if (request.level() != null) {
            certification.setLevel(request.level());
        }
        if (request.sortOrder() != null) {
            certification.setSortOrder(request.sortOrder());
        }
        certifications.save(certification);
        int bankSize = questions.findByCertificationIdOrderBySortOrderAsc(certification.getId()).size();
        return toCertificationNode(certification, module, bankSize);
    }

    @Transactional(readOnly = true)
    public List<StudioDtos.QuestionNode> practiceQuestions(UUID lessonId) {
        requireLesson(lessonId);
        return questions.findByLessonIdOrderBySortOrderAsc(lessonId).stream()
                .map(StudioService::toQuestionNode)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StudioDtos.QuestionNode> examQuestions(UUID certificationId) {
        requireCertification(certificationId);
        return questions.findByCertificationIdOrderBySortOrderAsc(certificationId).stream()
                .map(StudioService::toQuestionNode)
                .toList();
    }

    @Transactional
    public StudioDtos.QuestionNode createPracticeQuestion(UUID lessonId, StudioDtos.QuestionRequest request) {
        requireLesson(lessonId);
        return createQuestion(QuestionScope.PRACTICE, lessonId, request);
    }

    @Transactional
    public StudioDtos.QuestionNode createExamQuestion(UUID certificationId, StudioDtos.QuestionRequest request) {
        requireCertification(certificationId);
        return createQuestion(QuestionScope.EXAM, certificationId, request);
    }

    @Transactional
    public StudioDtos.QuestionNode updateQuestion(UUID id, StudioDtos.QuestionRequest request) {
        Question question = questions.findById(id)
                .orElseThrow(() -> ApiException.notFound("Question not found."));
        List<AnswerOption> options = request.options() == null ? question.getOptions() : request.options();
        List<String> correct = request.correctOptions() == null ? question.getCorrectOptions() : request.correctOptions();
        validateQuestion(options, correct);

        if (request.prompt() != null) {
            if (blank(request.prompt())) {
                throw ApiException.badRequest("A question needs a prompt.");
            }
            question.setPrompt(request.prompt());
        }
        if (request.promptZh() != null) {
            question.setPromptZh(request.promptZh());
        }
        if (request.options() != null) {
            question.setOptions(options);
        }
        if (request.optionsZh() != null) {
            question.setOptionsZh(request.optionsZh());
        }
        if (request.correctOptions() != null) {
            question.setCorrectOptions(correct);
        }
        if (request.explanation() != null) {
            question.setExplanation(request.explanation());
        }
        if (request.explanationZh() != null) {
            question.setExplanationZh(request.explanationZh());
        }
        if (request.difficulty() != null) {
            question.setDifficulty(parseDifficulty(request.difficulty()));
        }
        if (request.sortOrder() != null) {
            question.setSortOrder(request.sortOrder());
        }
        if (request.sourceLessonId() != null) {
            question.setSourceLessonId(request.sourceLessonId());
        }
        questions.save(question);
        return toQuestionNode(question);
    }

    @Transactional
    public StudioDtos.StatusResponse setStatus(String resource, UUID id, StudioDtos.StatusRequest request) {
        ContentStatus status = parseStatus(request == null ? null : request.status());
        switch (resource) {
            case "tracks" -> {
                Track track = requireTrack(id);
                if (status == ContentStatus.ACTIVE && blank(track.getName())) {
                    throw ApiException.badRequest("A track needs a name before it can be published.");
                }
                track.setStatus(status);
                tracks.save(track);
            }
            case "modules" -> {
                LearningModule module = requireModule(id);
                if (status == ContentStatus.ACTIVE && blank(module.getTitle())) {
                    throw ApiException.badRequest("A module needs a title before it can be published.");
                }
                module.setStatus(status);
                modules.save(module);
            }
            case "lessons" -> {
                Lesson lesson = requireLesson(id);
                if (status == ContentStatus.ACTIVE && (blank(lesson.getTitle()) || blank(lesson.getContentMd()))) {
                    throw ApiException.badRequest("A lesson needs a title and content before it can be published.");
                }
                lesson.setStatus(status);
                lessons.save(lesson);
            }
            case "certifications" -> {
                Certification certification = requireCertification(id);
                int bankSize = questions.findByCertificationIdOrderBySortOrderAsc(certification.getId()).size();
                if (status == ContentStatus.ACTIVE) {
                    if (certification.getQuestionCount() < 1) {
                        throw ApiException.badRequest("A certification needs at least one question per attempt.");
                    }
                    if (certification.getQuestionCount() > bankSize) {
                        throw ApiException.badRequest("The question bank is smaller than the number of questions per attempt.");
                    }
                    if (certification.getPassScore() < 0 || certification.getPassScore() > 100) {
                        throw ApiException.badRequest("The pass score must be between 0 and 100.");
                    }
                }
                certification.setLifecycleStatus(status);
                certification.setRetiredAt(status == ContentStatus.RETIRED ? LocalDate.now() : null);
                certifications.save(certification);
            }
            default -> throw ApiException.notFound("Unknown content resource.");
        }
        return new StudioDtos.StatusResponse(id, resource, status.name());
    }

    private StudioDtos.QuestionNode createQuestion(QuestionScope scope, UUID ownerId,
                                                   StudioDtos.QuestionRequest request) {
        if (blank(request.prompt())) {
            throw ApiException.badRequest("A question needs a prompt.");
        }
        validateQuestion(request.options(), request.correctOptions());
        int sortOrder = request.sortOrder() == null ? nextQuestionOrder(scope, ownerId) : request.sortOrder();
        Question question = new Question(UUID.randomUUID(), scope, scope == QuestionScope.PRACTICE ? ownerId : null,
                scope == QuestionScope.EXAM ? ownerId : null, request.prompt().trim(), request.options(),
                request.correctOptions(), request.explanation(), parseDifficulty(request.difficulty()), sortOrder);
        question.setPromptZh(request.promptZh());
        question.setOptionsZh(request.optionsZh());
        question.setExplanationZh(request.explanationZh());
        question.setSourceLessonId(request.sourceLessonId());
        questions.save(question);
        return toQuestionNode(question);
    }

    private static void validateQuestion(List<AnswerOption> options, List<String> correct) {
        if (options == null || options.size() < 2) {
            throw ApiException.badRequest("A question needs at least two options.");
        }
        Set<String> ids = new LinkedHashSet<>();
        for (AnswerOption option : options) {
            if (option == null || blank(option.id())) {
                throw ApiException.badRequest("Every option needs an id.");
            }
            if (!ids.add(option.id())) {
                throw ApiException.badRequest("Option ids must be unique.");
            }
        }
        if (correct == null || correct.isEmpty()) {
            throw ApiException.badRequest("Select at least one correct option.");
        }
        if (!ids.containsAll(correct)) {
            throw ApiException.badRequest("Correct options must reference the options provided.");
        }
    }

    private static ContentStatus parseStatus(String raw) {
        if (blank(raw)) {
            throw ApiException.badRequest("A status is required.");
        }
        try {
            return ContentStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Unknown content status: " + raw);
        }
    }

    private static Difficulty parseDifficulty(String raw) {
        if (blank(raw)) {
            return Difficulty.INTERMEDIATE;
        }
        try {
            return Difficulty.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Unknown difficulty: " + raw);
        }
    }

    private Track requireTrack(UUID id) {
        return tracks.findById(id).orElseThrow(() -> ApiException.notFound("Track not found."));
    }

    private LearningModule requireModule(UUID id) {
        return modules.findById(id).orElseThrow(() -> ApiException.notFound("Module not found."));
    }

    private Lesson requireLesson(UUID id) {
        return lessons.findById(id).orElseThrow(() -> ApiException.notFound("Lesson not found."));
    }

    private Certification requireCertification(UUID id) {
        return certifications.findById(id).orElseThrow(() -> ApiException.notFound("Certification not found."));
    }

    private int nextTrackOrder() {
        return tracks.findAllByOrderBySortOrderAsc().stream()
                .mapToInt(Track::getSortOrder).max().orElse(0) + 1;
    }

    private int nextModuleOrder(UUID trackId) {
        return modules.findByTrackIdOrderBySortOrderAsc(trackId).stream()
                .mapToInt(LearningModule::getSortOrder).max().orElse(0) + 1;
    }

    private int nextLessonOrder(UUID moduleId) {
        return lessons.findByModuleIdOrderBySortOrderAsc(moduleId).stream()
                .mapToInt(Lesson::getSortOrder).max().orElse(0) + 1;
    }

    private int nextCertificationOrder() {
        return certifications.findAllByOrderBySortOrderAsc().stream()
                .mapToInt(Certification::getSortOrder).max().orElse(0) + 1;
    }

    private int nextQuestionOrder(QuestionScope scope, UUID ownerId) {
        List<Question> existing = scope == QuestionScope.PRACTICE
                ? questions.findByLessonIdOrderBySortOrderAsc(ownerId)
                : questions.findByCertificationIdOrderBySortOrderAsc(ownerId);
        return existing.stream().mapToInt(Question::getSortOrder).max().orElse(0) + 1;
    }

    private static StudioDtos.TrackNode toTrackNode(Track track, List<LearningModule> moduleList,
                                                    Map<UUID, List<Lesson>> lessonsByModule) {
        List<StudioDtos.ModuleNode> modules = moduleList.stream()
                .map(module -> toModuleNode(module, lessonsByModule.getOrDefault(module.getId(), List.of())))
                .toList();
        return new StudioDtos.TrackNode(track.getId(), track.getCode(), track.getName(), track.getNameZh(),
                track.getTagline(), track.getTaglineZh(), track.getDescription(), track.getDescriptionZh(),
                track.getAccent(), track.getIcon(), track.getSortOrder(), track.getStatus().name(), modules);
    }

    private static StudioDtos.ModuleNode toModuleNode(LearningModule module, List<Lesson> moduleLessons) {
        return new StudioDtos.ModuleNode(module.getId(), module.getCode(), module.getTitle(), module.getTitleZh(),
                module.getSummary(), module.getSummaryZh(), module.getDescription(), module.getDescriptionZh(),
                module.getLevel(), module.getEstimatedMinutes(), module.getSortOrder(), module.getStatus().name(),
                module.getOutcomes(), module.getOutcomesZh(),
                moduleLessons.stream().map(StudioService::toLessonNode).toList());
    }

    private static StudioDtos.LessonNode toLessonNode(Lesson lesson) {
        return new StudioDtos.LessonNode(lesson.getId(), lesson.getTitle(), lesson.getTitleZh(),
                lesson.getSubtitle(), lesson.getSubtitleZh(), lesson.getContentMd(), lesson.getContentMdZh(),
                lesson.getLevel(), lesson.getEstimatedMinutes(), lesson.getSortOrder(), lesson.getStatus().name(),
                lesson.getKeyTakeaways(), lesson.getKeyTakeawaysZh(), lesson.getVideoTitle(), lesson.getVideoUrl(),
                lesson.getVideoSpeaker(), lesson.getVideoSummary(), lesson.getVideoTitleZh(),
                lesson.getVideoSummaryZh());
    }

    private static StudioDtos.CertificationNode toCertificationNode(Certification certification,
                                                                    LearningModule module, int bankSize) {
        return new StudioDtos.CertificationNode(certification.getId(), certification.getCode(),
                certification.getVersion(), certification.getTitle(), certification.getTitleZh(),
                certification.getDescription(), certification.getDescriptionZh(), certification.getModuleId(),
                module == null ? null : module.getTitle(), certification.getPassScore(),
                certification.getQuestionCount(), certification.getDurationMinutes(),
                certification.getValidMonths(), certification.getLevel(),
                certification.getLifecycleStatus().name(), certification.getSortOrder(), bankSize);
    }

    private static StudioDtos.QuestionNode toQuestionNode(Question question) {
        return new StudioDtos.QuestionNode(question.getId(), question.getPrompt(), question.getPromptZh(),
                question.getOptions(), question.getOptionsZh(), question.getCorrectOptions(),
                question.getExplanation(), question.getExplanationZh(), question.getDifficulty().name(),
                question.getSortOrder(), question.getSourceLessonId());
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static String value(String value, String fallback) {
        return value == null ? fallback : value;
    }

    private static int value(Integer value, int fallback) {
        return value == null ? fallback : value;
    }

    private static List<String> safeList(List<String> value) {
        return value == null ? List.of() : value;
    }
}
