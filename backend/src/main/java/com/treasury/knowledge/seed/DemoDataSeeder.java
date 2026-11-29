package com.treasury.knowledge.seed;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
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
import com.treasury.knowledge.catalog.VideoLink;
import com.treasury.knowledge.certification.AttemptStatus;
import com.treasury.knowledge.certification.Badge;
import com.treasury.knowledge.certification.BadgeRepository;
import com.treasury.knowledge.certification.ExamAttempt;
import com.treasury.knowledge.certification.ExamAttemptRepository;
import com.treasury.knowledge.config.AppProperties;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.LessonProgressRepository;
import com.treasury.knowledge.progress.ProgressStatus;
import com.treasury.knowledge.user.Role;
import com.treasury.knowledge.user.User;
import com.treasury.knowledge.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@Order(1)
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final String[] SEED_FILES = {
            "seed/tracks-business.yaml",
            "seed/tracks-technology.yaml",
            "seed/tracks-process.yaml",
            "seed/certifications.yaml"
    };

    private final AppProperties properties;
    private final UserRepository users;
    private final TrackRepository tracks;
    private final ModuleRepository modules;
    private final LessonRepository lessons;
    private final QuestionRepository questions;
    private final CertificationRepository certifications;
    private final LessonProgressRepository progressRepository;
    private final ExamAttemptRepository attempts;
    private final BadgeRepository badges;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper yamlMapper = new ObjectMapper(new YAMLFactory());

    public DemoDataSeeder(AppProperties properties, UserRepository users, TrackRepository tracks,
                          ModuleRepository modules, LessonRepository lessons, QuestionRepository questions,
                          CertificationRepository certifications, LessonProgressRepository progressRepository,
                          ExamAttemptRepository attempts, BadgeRepository badges, PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.users = users;
        this.tracks = tracks;
        this.modules = modules;
        this.lessons = lessons;
        this.questions = questions;
        this.certifications = certifications;
        this.progressRepository = progressRepository;
        this.attempts = attempts;
        this.badges = badges;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.seedEnabled()) {
            return;
        }
        seedUsers();
        seedContent();
        seedActivity();
    }

    private void seedUsers() {
        if (users.count() > 0) {
            return;
        }
        Instant now = Instant.now();
        Map<String, String> hashes = new HashMap<>();
        for (DemoUser demo : demoUsers()) {
            String hash = hashes.computeIfAbsent(demo.password(), passwordEncoder::encode);
            users.save(new User(UUID.randomUUID(), demo.email(), demo.name(), hash, demo.department(),
                    demo.team(), demo.title(), demo.role(), now.minus(180, ChronoUnit.DAYS)));
        }
        log.info("Seeded {} demo users", demoUsers().size());
    }

    private void seedContent() {
        List<SeedModels.ContentFile> files = new ArrayList<>();
        for (String file : SEED_FILES) {
            files.add(read(file));
        }

        int trackOrder = 0;
        for (SeedModels.ContentFile file : files) {
            for (SeedModels.TrackSeed seed : file.tracks()) {
                trackOrder++;
                upsertTrack(seed, trackOrder);
            }
        }
        log.info("Synchronised {} learning tracks", trackOrder);

        Map<String, LearningModule> modulesByCode = modules.findAll().stream()
                .collect(Collectors.toMap(LearningModule::getCode, Function.identity()));
        int certOrder = 0;
        for (SeedModels.ContentFile file : files) {
            for (SeedModels.CertificationSeed seed : file.certifications()) {
                certOrder++;
                upsertCertification(seed, certOrder, modulesByCode);
            }
        }
        log.info("Synchronised {} certification versions", certOrder);
    }

    private void upsertTrack(SeedModels.TrackSeed seed, int fallbackOrder) {
        Track track = tracks.findByCode(seed.code()).orElseGet(() -> new Track(UUID.randomUUID(), seed.code(),
                seed.name(), seed.tagline(), seed.description(), seed.accent(), seed.icon(),
                seed.sortOrder() == null ? fallbackOrder : seed.sortOrder(), ContentStatus.ACTIVE));
        track.setName(seed.name());
        track.setTagline(seed.tagline());
        track.setDescription(seed.description());
        track.setAccent(seed.accent());
        track.setIcon(seed.icon());
        track.setSortOrder(seed.sortOrder() == null ? fallbackOrder : seed.sortOrder());
        track.setStatus(ContentStatus.ACTIVE);
        tracks.save(track);

        int moduleOrder = 0;
        for (SeedModels.ModuleSeed moduleSeed : seed.modules()) {
            moduleOrder++;
            upsertModule(track, moduleSeed, moduleOrder);
        }
    }

    private void upsertModule(Track track, SeedModels.ModuleSeed seed, int fallbackOrder) {
        int sortOrder = seed.sortOrder() == null ? fallbackOrder : seed.sortOrder();
        LearningModule module = modules.findByCode(seed.code()).orElseGet(() -> new LearningModule(
                UUID.randomUUID(), track.getId(), seed.code(), seed.title(), seed.summary(), seed.description(),
                seed.level(), value(seed.estimatedMinutes(), 20), sortOrder, ContentStatus.ACTIVE,
                seed.outcomes(), List.of(), Instant.now()));
        module.setTrackId(track.getId());
        module.setTitle(seed.title());
        module.setSummary(seed.summary());
        module.setDescription(seed.description());
        module.setLevel(seed.level());
        module.setEstimatedMinutes(value(seed.estimatedMinutes(), 20));
        module.setSortOrder(sortOrder);
        module.setStatus(ContentStatus.ACTIVE);
        module.setOutcomes(seed.outcomes());
        module.setVideos(seed.videos().stream()
                .map(video -> new VideoLink(video.title(), video.url(), video.speaker(), video.duration(),
                        video.summary(), null, null))
                .toList());
        modules.save(module);

        List<Lesson> existingLessons = lessons.findByModuleIdOrderBySortOrderAsc(module.getId());
        int lessonOrder = 0;
        for (SeedModels.LessonSeed lessonSeed : seed.lessons()) {
            lessonOrder++;
            upsertLesson(module, lessonSeed, lessonOrder, existingLessons);
        }
    }

    private void upsertLesson(LearningModule module, SeedModels.LessonSeed seed, int sortOrder,
                              List<Lesson> existingLessons) {
        SeedModels.VideoSeed video = seed.video();
        Lesson lesson = existingLessons.stream()
                .filter(item -> item.getSortOrder() == sortOrder)
                .findFirst()
                .orElseGet(() -> new Lesson(UUID.randomUUID(), module.getId(), seed.title(), seed.subtitle(),
                        seed.contentMd(), video == null ? null : video.title(),
                        video == null ? null : video.url(), video == null ? null : video.speaker(),
                        video == null ? null : video.summary(), seed.keyTakeaways(),
                        value(seed.estimatedMinutes(), 15), sortOrder));
        lesson.setTitle(seed.title());
        lesson.setSubtitle(seed.subtitle());
        lesson.setContentMd(seed.contentMd());
        lesson.setVideoTitle(video == null ? null : video.title());
        lesson.setVideoUrl(video == null ? null : video.url());
        lesson.setVideoSpeaker(video == null ? null : video.speaker());
        lesson.setVideoSummary(video == null ? null : video.summary());
        lesson.setKeyTakeaways(seed.keyTakeaways());
        lesson.setEstimatedMinutes(value(seed.estimatedMinutes(), 15));
        lesson.setLevel(seed.level() == null || seed.level().isBlank() ? "INTERMEDIATE" : seed.level());
        lesson.setSortOrder(sortOrder);
        lessons.save(lesson);

        List<Question> existingPractice = questions.findByLessonIdOrderBySortOrderAsc(lesson.getId());
        int questionOrder = 0;
        for (SeedModels.QuestionSeed questionSeed : seed.practice()) {
            questionOrder++;
            final int order = questionOrder;
            Question built = toQuestion(questionSeed, QuestionScope.PRACTICE, lesson.getId(), null, questionOrder, null);
            Question existing = existingPractice.stream()
                    .filter(item -> item.getSortOrder() == order)
                    .findFirst()
                    .orElse(null);
            if (existing == null) {
                questions.save(built);
            } else {
                existing.setPrompt(built.getPrompt());
                existing.setOptions(built.getOptions());
                existing.setCorrectOptions(built.getCorrectOptions());
                existing.setExplanation(built.getExplanation());
                existing.setDifficulty(built.getDifficulty());
                existing.setSortOrder(questionOrder);
                questions.save(existing);
            }
        }
    }

    private void upsertCertification(SeedModels.CertificationSeed seed, int fallbackOrder,
                                     Map<String, LearningModule> modulesByCode) {
        LearningModule module = modulesByCode.get(seed.moduleCode());
        if (module == null) {
            throw new IllegalStateException("Unknown module code in certification seed: " + seed.moduleCode());
        }
        ContentStatus status = seed.lifecycleStatus() == null
                ? ContentStatus.ACTIVE
                : ContentStatus.valueOf(seed.lifecycleStatus());
        LocalDate effectiveFrom = seed.effectiveFrom() == null
                ? LocalDate.now()
                : LocalDate.parse(seed.effectiveFrom());
        LocalDate retiredAt = seed.retiredAt() == null ? null : LocalDate.parse(seed.retiredAt());
        int sortOrder = seed.sortOrder() == null ? fallbackOrder : seed.sortOrder();
        int bankSize = seed.questions().size();
        int questionCount = bankSize == 0
                ? 0
                : Math.min(Math.max(1, value(seed.questionCount(), bankSize)), bankSize);
        Certification certification = certifications.findByCodeAndVersion(seed.code(), seed.version())
                .orElseGet(() -> new Certification(UUID.randomUUID(), seed.code(), seed.version(), seed.title(),
                        seed.description(), module.getId(), value(seed.passScore(), 80), questionCount,
                        value(seed.durationMinutes(), 20), value(seed.validMonths(), 12), status, effectiveFrom,
                        retiredAt, sortOrder));
        certification.setTitle(seed.title());
        certification.setDescription(seed.description());
        certification.setModuleId(module.getId());
        certification.setPassScore(value(seed.passScore(), 80));
        certification.setQuestionCount(questionCount);
        certification.setDurationMinutes(value(seed.durationMinutes(), 20));
        certification.setValidMonths(value(seed.validMonths(), 12));
        certification.setLevel(seed.level());
        certification.setLifecycleStatus(status);
        certification.setEffectiveFrom(effectiveFrom);
        certification.setRetiredAt(retiredAt);
        certification.setSortOrder(sortOrder);
        certifications.save(certification);

        List<Lesson> moduleLessons = lessons.findByModuleIdOrderBySortOrderAsc(module.getId());
        List<Question> existingExam = questions.findByCertificationIdOrderBySortOrderAsc(certification.getId());
        int questionOrder = 0;
        for (SeedModels.QuestionSeed questionSeed : seed.questions()) {
            questionOrder++;
            final int order = questionOrder;
            UUID sourceLessonId = resolveLessonId(moduleLessons, questionSeed.lessonOrder());
            Question built = toQuestion(questionSeed, QuestionScope.EXAM, null, certification.getId(), questionOrder,
                    sourceLessonId);
            Question existing = existingExam.stream()
                    .filter(item -> item.getSortOrder() == order)
                    .findFirst()
                    .orElse(null);
            if (existing == null) {
                questions.save(built);
            } else {
                existing.setPrompt(built.getPrompt());
                existing.setOptions(built.getOptions());
                existing.setCorrectOptions(built.getCorrectOptions());
                existing.setExplanation(built.getExplanation());
                existing.setDifficulty(built.getDifficulty());
                existing.setSortOrder(questionOrder);
                existing.setSourceLessonId(sourceLessonId);
                questions.save(existing);
            }
        }
    }

    private void seedActivity() {
        if (attempts.count() > 0 || progressRepository.count() > 0 || badges.count() > 0) {
            return;
        }
        Map<String, User> byEmail = users.findAll().stream()
                .collect(Collectors.toMap(User::getEmail, Function.identity()));
        Map<String, Certification> byKey = certifications.findAll().stream()
                .collect(Collectors.toMap(cert -> cert.getCode() + ":" + cert.getVersion(), Function.identity()));
        Map<UUID, LearningModule> modulesById = modules.findAll().stream()
                .collect(Collectors.toMap(LearningModule::getId, Function.identity()));
        Map<UUID, Track> tracksById = tracks.findAll().stream()
                .collect(Collectors.toMap(Track::getId, Function.identity()));

        Certification irrbb2 = byKey.get("IRRBB:2.0");
        Certification irrbb1 = byKey.get("IRRBB:1.0");
        Certification liquidity = byKey.get("LIQUIDITY:1.0");
        Certification stress = byKey.get("STRESS:1.0");
        Certification clickhouse = byKey.get("CLICKHOUSE:2.0");
        Certification flink = byKey.get("FLINK:1.0");
        Certification kubernetes = byKey.get("KUBERNETES:1.0");
        Certification release12 = byKey.get("RELEASE:1.2");
        Certification release11 = byKey.get("RELEASE:1.1");

        User jordan = byEmail.get("jordan.lee@treasury.example");
        User alex = byEmail.get("admin@treasury.example");

        if (jordan != null) {
            completeLesson(jordan, "irrbb", 0, 3, 3, 40);
            completeLesson(jordan, "irrbb", 1, 3, 3, 30);
            startLesson(jordan, "irrbb", 2, 2, 3, 6);
            completeLesson(jordan, "liquidity", 0, 3, 3, 12);
            startLesson(jordan, "clickhouse", 0, 2, 3, 2);
            grant(jordan, irrbb1, 86, 210, modulesById, tracksById);
            grant(jordan, release11, 82, 410, modulesById, tracksById);
            failedAttempt(jordan, irrbb2, 76, 95);
        }

        if (alex != null) {
            grant(alex, irrbb2, 92, 70, modulesById, tracksById);
            grant(alex, release12, 90, 150, modulesById, tracksById);
            grant(alex, clickhouse, 88, 40, modulesById, tracksById);
        }

        List<User> learners = demoUsers().stream()
                .filter(demo -> demo.role() == Role.LEARNER)
                .map(demo -> byEmail.get(demo.email()))
                .filter(user -> user != null)
                .toList();

        Set<String> seeded = new HashSet<>();
        for (int i = 1; i < learners.size(); i++) {
            User user = learners.get(i);
            if (i % 2 == 0) {
                grant(user, irrbb2, 82 + (i * 3) % 15, 30 + i * 8, modulesById, tracksById, seeded);
            }
            if (i % 3 == 0) {
                grant(user, clickhouse, 78 + (i * 5) % 20, 20 + i * 6, modulesById, tracksById, seeded);
            }
            if (i % 4 == 0) {
                grant(user, release12, 80 + (i * 7) % 16, 45 + i * 5, modulesById, tracksById, seeded);
            }
            if (i % 5 == 0) {
                grant(user, kubernetes, 76 + (i * 4) % 20, 15 + i * 9, modulesById, tracksById, seeded);
            }
            if (i % 7 == 0) {
                grant(user, liquidity, 84, 420, modulesById, tracksById, seeded);
            }
            if (i % 5 == 1) {
                failedAttempt(user, flink, 68, 10 + i);
            }
            if (i % 6 == 2) {
                failedAttempt(user, stress, 72, 5 + i);
            }
        }
        log.info("Seeded demo progress, attempts and badges");
    }

    private void completeLesson(User user, String moduleCode, int lessonIndex, int practiceScore, int practiceTotal,
                                int daysAgo) {
        LessonProgress progress = progressFor(user, moduleCode, lessonIndex, practiceScore, practiceTotal, daysAgo);
        progress.complete(Instant.now().minus(daysAgo, ChronoUnit.DAYS));
        progressRepository.save(progress);
    }

    private void startLesson(User user, String moduleCode, int lessonIndex, int practiceScore, int practiceTotal,
                             int daysAgo) {
        progressRepository.save(progressFor(user, moduleCode, lessonIndex, practiceScore, practiceTotal, daysAgo));
    }

    private LessonProgress progressFor(User user, String moduleCode, int lessonIndex, int practiceScore,
                                       int practiceTotal, int daysAgo) {
        LearningModule module = modules.findByCode(moduleCode).orElseThrow();
        List<Lesson> moduleLessons = lessons.findByModuleIdOrderBySortOrderAsc(module.getId());
        Lesson lesson = moduleLessons.get(Math.min(lessonIndex, moduleLessons.size() - 1));
        Instant at = Instant.now().minus(daysAgo, ChronoUnit.DAYS);
        return new LessonProgress(UUID.randomUUID(), user.getId(), lesson.getId(), ProgressStatus.IN_PROGRESS,
                practiceScore, practiceTotal, null, at);
    }

    private void grant(User user, Certification certification, int score, int issuedDaysAgo,
                       Map<UUID, LearningModule> modulesById, Map<UUID, Track> tracksById) {
        grant(user, certification, score, issuedDaysAgo, modulesById, tracksById, new HashSet<>());
    }

    private void grant(User user, Certification certification, int score, int issuedDaysAgo,
                       Map<UUID, LearningModule> modulesById, Map<UUID, Track> tracksById, Set<String> seeded) {
        String key = user.getId() + ":" + certification.getId();
        if (!seeded.add(key)) {
            return;
        }
        Instant issuedAt = Instant.now().minus(issuedDaysAgo, ChronoUnit.DAYS);
        Instant expiresAt = issuedAt.atZone(ZoneOffset.UTC)
                .plusMonths(certification.getValidMonths())
                .toInstant();
        ExamAttempt attempt = new ExamAttempt(UUID.randomUUID(), user.getId(), certification.getId(),
                certification.getCode(), certification.getVersion(), certification.getQuestionCount(),
                issuedAt.minus(25, ChronoUnit.MINUTES), issuedAt.minus(25, ChronoUnit.MINUTES));
        attempt.submit(score, true, issuedAt);
        attempts.save(attempt);

        LearningModule module = modulesById.get(certification.getModuleId());
        Track track = module == null ? null : tracksById.get(module.getTrackId());
        badges.save(new Badge(UUID.randomUUID(), user.getId(), certification.getId(), certification.getCode(),
                certification.getTitle(), certification.getVersion(), module == null ? null : module.getTitle(),
                track == null ? null : track.getCode(), score, issuedAt, expiresAt));
    }

    private void failedAttempt(User user, Certification certification, int score, int daysAgo) {
        Instant submittedAt = Instant.now().minus(daysAgo, ChronoUnit.DAYS);
        ExamAttempt attempt = new ExamAttempt(UUID.randomUUID(), user.getId(), certification.getId(),
                certification.getCode(), certification.getVersion(), certification.getQuestionCount(),
                submittedAt.minus(20, ChronoUnit.MINUTES), submittedAt.minus(20, ChronoUnit.MINUTES));
        attempt.submit(score, false, submittedAt);
        attempts.save(attempt);
    }

    private Question toQuestion(SeedModels.QuestionSeed seed, QuestionScope scope, UUID lessonId,
                                UUID certificationId, int sortOrder, UUID sourceLessonId) {
        List<AnswerOption> options = new ArrayList<>();
        List<String> seedOptions = seed.options() == null ? List.of() : seed.options();
        for (int i = 0; i < seedOptions.size(); i++) {
            options.add(new AnswerOption(String.valueOf((char) ('A' + i)), seedOptions.get(i)));
        }
        Difficulty difficulty = seed.difficulty() == null
                ? Difficulty.FOUNDATION
                : Difficulty.valueOf(seed.difficulty());
        Question question = new Question(UUID.randomUUID(), scope, lessonId, certificationId, seed.prompt(), options,
                seed.correct() == null ? List.of() : seed.correct(), seed.explanation(), difficulty, sortOrder);
        question.setSourceLessonId(sourceLessonId);
        return question;
    }

    private static UUID resolveLessonId(List<Lesson> moduleLessons, Integer lessonOrder) {
        if (lessonOrder == null) {
            return null;
        }
        return moduleLessons.stream()
                .filter(lesson -> lesson.getSortOrder() == lessonOrder)
                .map(Lesson::getId)
                .findFirst()
                .orElse(null);
    }

    private SeedModels.ContentFile read(String resourcePath) {
        try (InputStream input = new ClassPathResource(resourcePath).getInputStream()) {
            return yamlMapper.readValue(input, SeedModels.ContentFile.class);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to load seed content " + resourcePath, ex);
        }
    }

    private static int value(Integer value, int fallback) {
        return value == null ? fallback : value;
    }

    private List<DemoUser> demoUsers() {
        return List.of(
                new DemoUser("admin@treasury.example", "Alex Chen", "Treasury", "ALM & Capital",
                        "Head of Treasury Analytics", Role.ADMIN, "Admin#2026"),
                new DemoUser("jordan.lee@treasury.example", "Jordan Lee", "Treasury", "Liquidity",
                        "Senior Treasury Analyst", Role.LEARNER, "Learner#2026"),
                new DemoUser("mei.lin@treasury.example", "Mei Lin", "Treasury", "ALM & Capital",
                        "Head of Treasury Risk", Role.LEARNER, "Learner#2026"),
                new DemoUser("daniel.okafor@treasury.example", "Daniel Okafor", "Treasury", "Markets",
                        "Rates Structurer", Role.LEARNER, "Learner#2026"),
                new DemoUser("priya.raman@treasury.example", "Priya Raman", "Risk", "Market Risk",
                        "Risk Manager", Role.LEARNER, "Learner#2026"),
                new DemoUser("sofia.alvarez@treasury.example", "Sofia Alvarez", "Risk", "Liquidity Risk",
                        "Senior Analyst", Role.LEARNER, "Learner#2026"),
                new DemoUser("kenji.watanabe@treasury.example", "Kenji Watanabe", "Risk", "Stress Testing",
                        "Lead Modeller", Role.LEARNER, "Learner#2026"),
                new DemoUser("amara.bello@treasury.example", "Amara Bello", "Data Platform",
                        "Analytics Engineering", "Staff Engineer", Role.LEARNER, "Learner#2026"),
                new DemoUser("leo.martins@treasury.example", "Leo Martins", "Data Platform", "Streaming",
                        "Senior Engineer", Role.LEARNER, "Learner#2026"),
                new DemoUser("nina.petrova@treasury.example", "Nina Petrova", "Engineering", "Platform",
                        "SRE Lead", Role.LEARNER, "Learner#2026"),
                new DemoUser("omar.haddad@treasury.example", "Omar Haddad", "Engineering", "Release Engineering",
                        "Build & Release Engineer", Role.LEARNER, "Learner#2026"),
                new DemoUser("grace.kim@treasury.example", "Grace Kim", "Finance Ops", "Product Control",
                        "Finance Manager", Role.LEARNER, "Learner#2026"),
                new DemoUser("tom.becker@treasury.example", "Tom Becker", "Internal Audit", "Treasury Audit",
                        "Audit Manager", Role.LEARNER, "Learner#2026"),
                new DemoUser("elena.rossi@treasury.example", "Elena Rossi", "Treasury", "Liquidity",
                        "Treasury Analyst", Role.LEARNER, "Learner#2026"),
                new DemoUser("wei.zhang@treasury.example", "Wei Zhang", "Data Platform", "BI & Reporting",
                        "Analytics Engineer", Role.LEARNER, "Learner#2026"),
                new DemoUser("fatima.noor@treasury.example", "Fatima Noor", "Risk", "Market Risk",
                        "Analyst", Role.LEARNER, "Learner#2026"),
                new DemoUser("samuel.adeyemi@treasury.example", "Samuel Adeyemi", "Engineering", "Platform",
                        "Platform Engineer", Role.LEARNER, "Learner#2026"),
                new DemoUser("hana.sato@treasury.example", "Hana Sato", "Finance Ops", "Balance Sheet Control",
                        "Controller", Role.LEARNER, "Learner#2026")
        );
    }

    private record DemoUser(String email, String name, String department, String team, String title,
                            Role role, String password) {
    }
}
