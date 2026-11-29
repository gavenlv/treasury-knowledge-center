package com.treasury.knowledge.acceptance;

import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.seed.DemoDataSeeder;
import com.treasury.knowledge.seed.TranslationOverlaySeeder;
import com.treasury.knowledge.user.Role;
import com.treasury.knowledge.user.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Verifies that re-running the seed no longer overwrites publisher edits.
 */
@SpringBootTest(properties = "app.seed-enabled=true")
@ActiveProfiles("test")
@Transactional
class SeedIdempotencyAcceptanceTest {

    @Autowired
    private ModuleRepository modules;
    @Autowired
    private LessonRepository lessons;
    @Autowired
    private UserRepository users;
    @Autowired
    private DemoDataSeeder demoDataSeeder;
    @Autowired
    private TranslationOverlaySeeder translationOverlaySeeder;

    @Test
    @DisplayName("Scenario: 编辑内容在重启后仍然保留")
    void publisherEditsSurviveSeedReruns() throws Exception {
        Lesson lesson = lessons.findByModuleIdOrderBySortOrderAsc(
                modules.findByCode("irrbb").orElseThrow().getId()).get(0);
        lesson.setTitle("Publisher edited title");
        lesson.setContentMd("Publisher edited body");
        lesson.setContentMdZh("发布者编辑的中文正文");
        lessons.saveAndFlush(lesson);

        demoDataSeeder.run(null);
        translationOverlaySeeder.run(null);

        Lesson reloaded = lessons.findById(lesson.getId()).orElseThrow();
        assertThat(reloaded.getTitle()).isEqualTo("Publisher edited title");
        assertThat(reloaded.getContentMd()).isEqualTo("Publisher edited body");
        assertThat(reloaded.getContentMdZh()).isEqualTo("发布者编辑的中文正文");
    }

    @Test
    @DisplayName("Scenario: 已有数据库会补建发布者演示账号")
    void publisherDemoAccountIsAddedWithoutTouchingExistingUsers() {
        var publisher = users.findByEmailIgnoreCase("publisher@treasury.example").orElseThrow();
        assertThat(publisher.getRole()).isEqualTo(Role.PUBLISHER);
        assertThat(users.findByEmailIgnoreCase("admin@treasury.example")).isPresent();
    }
}
