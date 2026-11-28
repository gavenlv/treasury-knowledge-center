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
    void irrbbAndClickHouseHaveFullBanksAndSampledExams() {
        Certification irrbb = certifications.findByCodeAndVersion("IRRBB", "2.0").orElseThrow();
        Certification clickhouse = certifications.findByCodeAndVersion("CLICKHOUSE", "2.0").orElseThrow();

        assertThat(irrbb.getQuestionCount()).isEqualTo(10);
        assertThat(clickhouse.getQuestionCount()).isEqualTo(20);
        assertThat(questions.findByCertificationIdOrderBySortOrderAsc(irrbb.getId())).hasSize(15);
        assertThat(questions.findByCertificationIdOrderBySortOrderAsc(clickhouse.getId())).hasSize(60);
    }

    @Test
    void examQuestionsLinkBackToLessonsAndCarryChineseTranslations() {
        for (String[] key : List.of(new String[]{"IRRBB", "2.0"}, new String[]{"CLICKHOUSE", "2.0"})) {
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
    }
}
