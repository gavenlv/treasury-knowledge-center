package com.treasury.knowledge.seed;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.LearningModule;
import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionRepository;
import com.treasury.knowledge.catalog.Track;
import com.treasury.knowledge.catalog.TrackRepository;
import com.treasury.knowledge.catalog.VideoLink;
import com.treasury.knowledge.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Applies the Chinese translation overlay on top of the English seed content.
 * Safe to run repeatedly: every field is matched by a stable business key
 * (track code, module code, lesson sort order, question sort order, certification code + version).
 */
@Component
@Order(2)
public class TranslationOverlaySeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TranslationOverlaySeeder.class);
    private static final String OVERLAY_PATTERN = "classpath:seed/i18n-zh-*.yaml";

    private final AppProperties properties;
    private final TrackRepository tracks;
    private final ModuleRepository modules;
    private final LessonRepository lessons;
    private final QuestionRepository questions;
    private final CertificationRepository certifications;
    private final ObjectMapper yamlMapper = new ObjectMapper(new YAMLFactory());

    public TranslationOverlaySeeder(AppProperties properties, TrackRepository tracks, ModuleRepository modules,
                                    LessonRepository lessons, QuestionRepository questions,
                                    CertificationRepository certifications) {
        this.properties = properties;
        this.tracks = tracks;
        this.modules = modules;
        this.lessons = lessons;
        this.questions = questions;
        this.certifications = certifications;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.seedEnabled()) {
            return;
        }
        TranslationFile file = readAll();
        int count = 0;
        count += applyTracks(file.tracks());
        count += applyModules(file.modules());
        count += applyLessons(file.lessons());
        count += applyCertifications(file.certifications());
        log.info("Applied {} Chinese translation overlays", count);
    }

    private int applyTracks(List<TrackTranslation> translations) {
        int applied = 0;
        for (TrackTranslation translation : safe(translations)) {
            Track track = tracks.findByCode(translation.code()).orElse(null);
            if (track == null) {
                continue;
            }
            if (translation.nameZh() != null && blank(track.getNameZh())) {
                track.setNameZh(translation.nameZh());
            }
            if (translation.taglineZh() != null && blank(track.getTaglineZh())) {
                track.setTaglineZh(translation.taglineZh());
            }
            if (translation.descriptionZh() != null && blank(track.getDescriptionZh())) {
                track.setDescriptionZh(translation.descriptionZh());
            }
            tracks.save(track);
            applied++;
        }
        return applied;
    }

    private int applyModules(List<ModuleTranslation> translations) {
        int applied = 0;
        for (ModuleTranslation translation : safe(translations)) {
            LearningModule module = modules.findByCode(translation.code()).orElse(null);
            if (module == null) {
                continue;
            }
            if (translation.titleZh() != null && blank(module.getTitleZh())) {
                module.setTitleZh(translation.titleZh());
            }
            if (translation.summaryZh() != null && blank(module.getSummaryZh())) {
                module.setSummaryZh(translation.summaryZh());
            }
            if (translation.descriptionZh() != null && blank(module.getDescriptionZh())) {
                module.setDescriptionZh(translation.descriptionZh());
            }
            if (translation.outcomesZh() != null && isEmpty(module.getOutcomesZh())) {
                module.setOutcomesZh(translation.outcomesZh());
            }
            if (translation.videos() != null && !translation.videos().isEmpty()) {
                module.setVideos(mergeVideos(module.getVideos(), translation.videos()));
            }
            modules.save(module);
            applied++;
        }
        return applied;
    }

    private static List<VideoLink> mergeVideos(List<VideoLink> videos, List<VideoTranslation> translations) {
        List<VideoLink> result = new ArrayList<>(videos);
        for (VideoTranslation translation : translations) {
            int index = translation.index() == null ? -1 : translation.index();
            if (index < 0 || index >= result.size()) {
                continue;
            }
            VideoLink current = result.get(index);
            String titleZh = blank(current.titleZh()) ? translation.titleZh() : current.titleZh();
            String summaryZh = blank(current.summaryZh()) ? translation.summaryZh() : current.summaryZh();
            result.set(index, current.withTranslations(titleZh, summaryZh));
        }
        return result;
    }

    private int applyLessons(List<LessonTranslation> translations) {
        int applied = 0;
        for (LessonTranslation translation : safe(translations)) {
            LearningModule module = modules.findByCode(translation.moduleCode()).orElse(null);
            if (module == null || translation.sortOrder() == null) {
                continue;
            }
            Lesson lesson = lessons.findByModuleIdOrderBySortOrderAsc(module.getId()).stream()
                    .filter(item -> item.getSortOrder() == translation.sortOrder())
                    .findFirst()
                    .orElse(null);
            if (lesson == null) {
                continue;
            }
            if (translation.titleZh() != null && blank(lesson.getTitleZh())) {
                lesson.setTitleZh(translation.titleZh());
            }
            if (translation.subtitleZh() != null && blank(lesson.getSubtitleZh())) {
                lesson.setSubtitleZh(translation.subtitleZh());
            }
            if (translation.contentMdZh() != null && blank(lesson.getContentMdZh())) {
                lesson.setContentMdZh(translation.contentMdZh());
            }
            if (translation.keyTakeawaysZh() != null && isEmpty(lesson.getKeyTakeawaysZh())) {
                lesson.setKeyTakeawaysZh(translation.keyTakeawaysZh());
            }
            if (translation.videoTitleZh() != null && blank(lesson.getVideoTitleZh())) {
                lesson.setVideoTitleZh(translation.videoTitleZh());
            }
            if (translation.videoSummaryZh() != null && blank(lesson.getVideoSummaryZh())) {
                lesson.setVideoSummaryZh(translation.videoSummaryZh());
            }
            lessons.save(lesson);
            applyPracticeQuestions(lesson, translation.practice());
            applied++;
        }
        return applied;
    }

    private void applyPracticeQuestions(Lesson lesson, List<QuestionTranslation> translations) {
        if (translations == null || translations.isEmpty()) {
            return;
        }
        List<Question> existing = questions.findByLessonIdOrderBySortOrderAsc(lesson.getId());
        for (QuestionTranslation translation : translations) {
            if (translation.sortOrder() == null) {
                continue;
            }
            Question question = existing.stream()
                    .filter(item -> item.getSortOrder() == translation.sortOrder())
                    .findFirst()
                    .orElse(null);
            if (question != null) {
                applyQuestionTranslation(question, translation);
            }
        }
    }

    private int applyCertifications(List<CertificationTranslation> translations) {
        int applied = 0;
        for (CertificationTranslation translation : safe(translations)) {
            Certification certification = certifications
                    .findByCodeAndVersion(translation.code(), translation.version())
                    .orElse(null);
            if (certification == null) {
                continue;
            }
            if (translation.titleZh() != null && blank(certification.getTitleZh())) {
                certification.setTitleZh(translation.titleZh());
            }
            if (translation.descriptionZh() != null && blank(certification.getDescriptionZh())) {
                certification.setDescriptionZh(translation.descriptionZh());
            }
            certifications.save(certification);
            if (translation.questions() != null) {
                List<Question> existing = questions
                        .findByCertificationIdOrderBySortOrderAsc(certification.getId());
                for (QuestionTranslation questionTranslation : translation.questions()) {
                    if (questionTranslation.sortOrder() == null) {
                        continue;
                    }
                    existing.stream()
                            .filter(item -> item.getSortOrder() == questionTranslation.sortOrder())
                            .findFirst()
                            .ifPresent(question -> applyQuestionTranslation(question, questionTranslation));
                }
            }
            applied++;
        }
        return applied;
    }

    private void applyQuestionTranslation(Question question, QuestionTranslation translation) {
        if (translation.promptZh() != null && blank(question.getPromptZh())) {
            question.setPromptZh(translation.promptZh());
        }
        if (translation.explanationZh() != null && blank(question.getExplanationZh())) {
            question.setExplanationZh(translation.explanationZh());
        }
        if (translation.optionsZh() != null && isEmpty(question.getOptionsZh())) {
            List<AnswerOption> optionsZh = new ArrayList<>();
            List<AnswerOption> baseOptions = question.getOptions();
            for (int i = 0; i < translation.optionsZh().size(); i++) {
                String id = i < baseOptions.size()
                        ? baseOptions.get(i).id()
                        : String.valueOf((char) ('A' + i));
                optionsZh.add(new AnswerOption(id, translation.optionsZh().get(i)));
            }
            question.setOptionsZh(optionsZh);
        }
        questions.save(question);
    }

    private TranslationFile readAll() {
        List<TrackTranslation> tracks = new ArrayList<>();
        List<ModuleTranslation> modules = new ArrayList<>();
        List<LessonTranslation> lessons = new ArrayList<>();
        List<CertificationTranslation> certifications = new ArrayList<>();
        Resource[] resources;
        try {
            resources = new PathMatchingResourcePatternResolver().getResources(OVERLAY_PATTERN);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to scan translation overlays", ex);
        }
        for (Resource resource : resources) {
            try (InputStream input = resource.getInputStream()) {
                TranslationFile file = yamlMapper.readValue(input, TranslationFile.class);
                if (file == null) {
                    continue;
                }
                tracks.addAll(safe(file.tracks()));
                modules.addAll(safe(file.modules()));
                lessons.addAll(safe(file.lessons()));
                certifications.addAll(safe(file.certifications()));
            } catch (Exception ex) {
                throw new IllegalStateException("Unable to load translation overlay " + resource, ex);
            }
        }
        log.info("Loaded Chinese overlays from {} files", resources.length);
        return new TranslationFile(tracks, modules, lessons, certifications);
    }

    private static <T> List<T> safe(List<T> value) {
        return value == null ? List.of() : value;
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static <T> boolean isEmpty(List<T> value) {
        return value == null || value.isEmpty();
    }

    public record TranslationFile(List<TrackTranslation> tracks, List<ModuleTranslation> modules,
                                  List<LessonTranslation> lessons,
                                  List<CertificationTranslation> certifications) {
    }

    public record TrackTranslation(String code, String nameZh, String taglineZh, String descriptionZh) {
    }

    public record ModuleTranslation(String code, String titleZh, String summaryZh, String descriptionZh,
                                    List<String> outcomesZh, List<VideoTranslation> videos) {
    }

    public record VideoTranslation(Integer index, String titleZh, String summaryZh) {
    }

    public record LessonTranslation(String moduleCode, Integer sortOrder, String titleZh, String subtitleZh,
                                    String contentMdZh, List<String> keyTakeawaysZh, String videoTitleZh,
                                    String videoSummaryZh, List<QuestionTranslation> practice) {
    }

    public record CertificationTranslation(String code, String version, String titleZh, String descriptionZh,
                                           List<QuestionTranslation> questions) {
    }

    public record QuestionTranslation(Integer sortOrder, String promptZh, List<String> optionsZh,
                                      String explanationZh) {
    }
}
