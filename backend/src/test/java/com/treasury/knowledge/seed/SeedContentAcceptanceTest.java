package com.treasury.knowledge.seed;

import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Verifies that the shipped YAML content parses, seeds and receives its Chinese overlay.
 */
@SpringBootTest(properties = "app.seed-enabled=true")
@ActiveProfiles("test")
class SeedContentAcceptanceTest {

    @Autowired
    private CertificationRepository certifications;
    @Autowired
    private QuestionRepository questions;
    @Autowired
    private ModuleRepository modules;
    @Autowired
    private LessonRepository lessons;

    @Test
    void clickHouseHasAThreeLevelPathWithBanksAndSampledExams() {
        Certification foundation = certifications.findByCodeAndVersion("CLICKHOUSE-FOUNDATION", "1.0").orElseThrow();
        Certification intermediate = certifications
                .findByCodeAndVersion("CLICKHOUSE-INTERMEDIATE", "1.0").orElseThrow();
        Certification advanced = certifications.findByCodeAndVersion("CLICKHOUSE", "2.0").orElseThrow();

        assertThat(foundation.getQuestionCount()).isEqualTo(10);
        assertThat(intermediate.getQuestionCount()).isEqualTo(12);
        assertThat(advanced.getQuestionCount()).isEqualTo(20);
        assertThat(foundation.getLevel()).isEqualTo("FOUNDATION");
        assertThat(intermediate.getLevel()).isEqualTo("INTERMEDIATE");
        assertThat(advanced.getLevel()).isEqualTo("ADVANCED");
        assertThat(questions.findByCertificationIdOrderBySortOrderAsc(foundation.getId())).hasSize(15);
        assertThat(questions.findByCertificationIdOrderBySortOrderAsc(intermediate.getId())).hasSize(18);
        assertThat(questions.findByCertificationIdOrderBySortOrderAsc(advanced.getId())).hasSize(60);
    }

    @Test
    void clickHouseLessonsAreLeveledAndIllustrated() {
        var module = modules.findByCode("clickhouse").orElseThrow();
        List<Lesson> moduleLessons = lessons.findByModuleIdOrderBySortOrderAsc(module.getId());

        assertThat(moduleLessons).hasSize(14);
        assertThat(moduleLessons.subList(0, 4)).allSatisfy(lesson -> {
            assertThat(lesson.getLevel()).isEqualTo("Foundation");
            assertThat(lesson.getContentMd()).contains("```mermaid");
            assertThat(lesson.getContentMdZh()).contains("```mermaid");
        });
        assertThat(moduleLessons.subList(4, 9)).allSatisfy(lesson -> assertThat(lesson.getLevel()).isEqualTo("Intermediate"));
        assertThat(moduleLessons.subList(9, 14)).allSatisfy(lesson -> assertThat(lesson.getLevel()).isEqualTo("Advanced"));
        assertThat(moduleLessons).allSatisfy(lesson -> assertThat(lesson.getContentMd()).contains("```mermaid"));
    }

    @Test
    void examQuestionsLinkBackToLessonsAndCarryChineseTranslations() {
        for (String[] key : List.of(new String[]{"IRRBB", "2.0"},
                new String[]{"CLICKHOUSE-FOUNDATION", "1.0"},
                new String[]{"CLICKHOUSE-INTERMEDIATE", "1.0"},
                new String[]{"CLICKHOUSE", "2.0"})) {
            Certification certification = certifications.findByCodeAndVersion(key[0], key[1]).orElseThrow();
            List<Question> bank = questions.findByCertificationIdOrderBySortOrderAsc(certification.getId());

            assertThat(bank).allSatisfy(question -> {
                assertThat(question.getSourceLessonId()).isNotNull();
                assertThat(question.getPromptZh()).isNotBlank();
            });
        }
    }

    @Test
    void lessonContentHasAChineseOverlay() {
        var irrbbModule = modules.findByCode("irrbb").orElseThrow();
        List<Lesson> moduleLessons = lessons.findByModuleIdOrderBySortOrderAsc(irrbbModule.getId());

        assertThat(moduleLessons).isNotEmpty();
        assertThat(moduleLessons.get(0).getTitleZh()).isNotBlank();
        assertThat(moduleLessons.get(0).getContentMdZh()).isNotBlank();

        var clickHouseModule = modules.findByCode("clickhouse").orElseThrow();
        assertThat(lessons.findByModuleIdOrderBySortOrderAsc(clickHouseModule.getId()))
                .allSatisfy(lesson -> {
                    assertThat(lesson.getTitleZh()).isNotBlank();
                    assertThat(lesson.getContentMdZh()).isNotBlank();
                });
    }
}
