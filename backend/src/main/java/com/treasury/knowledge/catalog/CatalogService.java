package com.treasury.knowledge.catalog;

import com.treasury.knowledge.common.ApiException;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.LessonProgressRepository;
import com.treasury.knowledge.progress.ProgressStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CatalogService {

    private final TrackRepository tracks;
    private final ModuleRepository modules;
    private final LessonRepository lessons;
    private final CertificationRepository certifications;
    private final QuestionRepository questions;
    private final LessonProgressRepository progress;

    public CatalogService(TrackRepository tracks, ModuleRepository modules, LessonRepository lessons,
                          CertificationRepository certifications, QuestionRepository questions,
                          LessonProgressRepository progress) {
        this.tracks = tracks;
        this.modules = modules;
        this.lessons = lessons;
        this.certifications = certifications;
        this.questions = questions;
        this.progress = progress;
    }

    public List<CatalogDtos.TrackCard> listTracks(UUID userId) {
        List<Track> allTracks = tracks.findAllByOrderBySortOrderAsc().stream()
                .filter(track -> track.getStatus() == ContentStatus.ACTIVE)
                .toList();
        Map<UUID, Track> activeTracks = allTracks.stream()
                .collect(Collectors.toMap(Track::getId, Function.identity()));
        List<LearningModule> allModules = modules.findAllByOrderBySortOrderAsc().stream()
                .filter(module -> module.getStatus() == ContentStatus.ACTIVE
                        && activeTracks.containsKey(module.getTrackId()))
                .toList();
        Map<UUID, LearningModule> activeModules = allModules.stream()
                .collect(Collectors.toMap(LearningModule::getId, Function.identity()));
        List<Lesson> allLessons = lessons.findAllByOrderByModuleIdAscSortOrderAsc().stream()
                .filter(lesson -> lesson.getStatus() == ContentStatus.ACTIVE
                        && activeModules.containsKey(lesson.getModuleId()))
                .toList();
        Map<UUID, LessonProgress> progressByLesson = progressMap(userId);

        Map<UUID, List<LearningModule>> modulesByTrack = allModules.stream()
                .collect(Collectors.groupingBy(LearningModule::getTrackId));
        Map<UUID, List<Lesson>> lessonsByModule = allLessons.stream()
                .collect(Collectors.groupingBy(Lesson::getModuleId));

        List<CatalogDtos.TrackCard> result = new ArrayList<>();
        for (Track track : allTracks) {
            List<LearningModule> trackModules = modulesByTrack.getOrDefault(track.getId(), List.of());
            int totalLessons = 0;
            int completed = 0;
            for (LearningModule module : trackModules) {
                List<Lesson> moduleLessons = lessonsByModule.getOrDefault(module.getId(), List.of());
                totalLessons += moduleLessons.size();
                completed += completedCount(moduleLessons, progressByLesson);
            }
            result.add(toTrackCard(track, trackModules.size(), totalLessons, completed));
        }
        return result;
    }

    public CatalogDtos.TrackDetail getTrack(String code, UUID userId) {
        Track track = tracks.findByCode(code)
                .filter(item -> item.getStatus() == ContentStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Learning track not found."));
        List<LearningModule> trackModules = modules.findByTrackIdOrderBySortOrderAsc(track.getId()).stream()
                .filter(module -> module.getStatus() == ContentStatus.ACTIVE)
                .toList();
        List<Certification> allCertifications = certifications.findAllByOrderBySortOrderAsc().stream()
                .filter(certification -> certification.getLifecycleStatus() == ContentStatus.ACTIVE)
                .toList();
        Map<UUID, List<Certification>> certsByModule = allCertifications.stream()
                .collect(Collectors.groupingBy(Certification::getModuleId));
        Map<UUID, List<Lesson>> lessonsByModule = lessons.findAllByOrderByModuleIdAscSortOrderAsc().stream()
                .filter(lesson -> lesson.getStatus() == ContentStatus.ACTIVE)
                .collect(Collectors.groupingBy(Lesson::getModuleId));
        Map<UUID, LessonProgress> progressByLesson = progressMap(userId);

        int totalLessons = 0;
        int completed = 0;
        List<CatalogDtos.ModuleCard> moduleCards = new ArrayList<>();
        for (LearningModule module : trackModules) {
            List<Lesson> moduleLessons = lessonsByModule.getOrDefault(module.getId(), List.of());
            int moduleCompleted = completedCount(moduleLessons, progressByLesson);
            totalLessons += moduleLessons.size();
            completed += moduleCompleted;
            Certification certification = preferredCertification(certsByModule.get(module.getId()));
            moduleCards.add(new CatalogDtos.ModuleCard(
                    module.getId(), module.getCode(), module.getTitle(), module.getSummary(), module.getLevel(),
                    module.getEstimatedMinutes(), moduleLessons.size(), moduleCompleted,
                    percent(moduleCompleted, moduleLessons.size()),
                    certification == null ? null : toBrief(certification),
                    module.getTitleZh(), module.getSummaryZh()
            ));
        }
        return new CatalogDtos.TrackDetail(toTrackCard(track, trackModules.size(), totalLessons, completed),
                moduleCards);
    }

    public CatalogDtos.ModuleDetail getModule(UUID moduleId, UUID userId) {
        LearningModule module = modules.findById(moduleId)
                .filter(item -> item.getStatus() == ContentStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Module not found."));
        Track track = tracks.findById(module.getTrackId())
                .filter(item -> item.getStatus() == ContentStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Track not found."));
        List<Lesson> moduleLessons = lessons.findByModuleIdOrderBySortOrderAsc(module.getId()).stream()
                .filter(lesson -> lesson.getStatus() == ContentStatus.ACTIVE)
                .toList();
        Map<UUID, LessonProgress> progressByLesson = progressMap(userId);
        Map<UUID, Long> practiceCounts = questions.findAll().stream()
                .filter(question -> question.getLessonId() != null)
                .collect(Collectors.groupingBy(Question::getLessonId, Collectors.counting()));

        List<CatalogDtos.LessonCard> lessonCards = new ArrayList<>();
        int completed = 0;
        for (Lesson lesson : moduleLessons) {
            LessonProgress lessonProgress = progressByLesson.get(lesson.getId());
            if (lessonProgress != null && lessonProgress.getStatus() == ProgressStatus.COMPLETED) {
                completed++;
            }
            lessonCards.add(new CatalogDtos.LessonCard(
                    lesson.getId(), lesson.getTitle(), lesson.getSubtitle(), lesson.getEstimatedMinutes(),
                    lesson.getLevel(),
                    lessonProgress == null ? "NOT_STARTED" : lessonProgress.getStatus().name(),
                    lesson.getVideoUrl() != null && !lesson.getVideoUrl().isBlank(),
                    lesson.getVideoSpeaker(),
                    practiceCounts.getOrDefault(lesson.getId(), 0L).intValue(),
                    lessonProgress == null ? 0 : lessonProgress.getPracticeScore(),
                    lessonProgress == null ? 0 : lessonProgress.getPracticeTotal(),
                    lesson.getTitleZh(), lesson.getSubtitleZh()
            ));
        }

        Certification certification = preferredCertification(certifications.findByModuleId(module.getId()));
        List<CatalogDtos.VideoDto> videos = module.getVideos().stream()
                .map(video -> new CatalogDtos.VideoDto(video.title(), video.url(), video.speaker(),
                        video.duration(), video.summary(), video.titleZh(), video.summaryZh()))
                .toList();

        return new CatalogDtos.ModuleDetail(
                module.getId(), module.getCode(), module.getTitle(), module.getSummary(), module.getDescription(),
                module.getLevel(), module.getEstimatedMinutes(), track.getCode(), track.getName(), track.getAccent(),
                module.getOutcomes(), videos, lessonCards,
                certification == null ? null : toBrief(certification),
                percent(completed, moduleLessons.size()),
                module.getTitleZh(), module.getSummaryZh(), module.getDescriptionZh(), module.getOutcomesZh(),
                track.getNameZh()
        );
    }

    public Map<UUID, LearningModule> moduleMap() {
        return modules.findAll().stream().collect(Collectors.toMap(LearningModule::getId, Function.identity()));
    }

    public Map<UUID, Track> trackMap() {
        return tracks.findAll().stream().collect(Collectors.toMap(Track::getId, Function.identity()));
    }

    public Map<UUID, Lesson> lessonMap() {
        return lessons.findAll().stream().collect(Collectors.toMap(Lesson::getId, Function.identity()));
    }

    private Map<UUID, LessonProgress> progressMap(UUID userId) {
        Map<UUID, LessonProgress> result = new HashMap<>();
        for (LessonProgress item : progress.findByUserId(userId)) {
            result.put(item.getLessonId(), item);
        }
        return result;
    }

    private static int completedCount(List<Lesson> moduleLessons, Map<UUID, LessonProgress> progressByLesson) {
        int completed = 0;
        for (Lesson lesson : moduleLessons) {
            LessonProgress item = progressByLesson.get(lesson.getId());
            if (item != null && item.getStatus() == ProgressStatus.COMPLETED) {
                completed++;
            }
        }
        return completed;
    }

    private static CatalogDtos.TrackCard toTrackCard(Track track, int moduleCount, int lessonCount,
                                                     int completed) {
        return new CatalogDtos.TrackCard(track.getId(), track.getCode(), track.getName(), track.getTagline(),
                track.getDescription(), track.getAccent(), track.getIcon(), moduleCount, lessonCount, completed,
                percent(completed, lessonCount), track.getNameZh(), track.getTaglineZh(), track.getDescriptionZh());
    }

    private static CatalogDtos.CertificationBrief toBrief(Certification certification) {
        return new CatalogDtos.CertificationBrief(certification.getId(), certification.getCode(),
                certification.getVersion(), certification.getTitle(), certification.getPassScore(),
                certification.getQuestionCount(), certification.getDurationMinutes(),
                certification.getValidMonths(), certification.getLifecycleStatus().name(),
                certification.getTitleZh());
    }

    public static Certification preferredCertification(List<Certification> certifications) {
        if (certifications == null || certifications.isEmpty()) {
            return null;
        }
        return certifications.stream()
                .filter(certification -> certification.getLifecycleStatus() == ContentStatus.ACTIVE)
                .findFirst()
                .orElse(null);
    }

    public static int percent(int part, int total) {
        if (total <= 0) {
            return 0;
        }
        return (int) Math.round(part * 100.0 / total);
    }
}
