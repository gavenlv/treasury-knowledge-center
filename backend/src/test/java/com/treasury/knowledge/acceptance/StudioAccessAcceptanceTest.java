package com.treasury.knowledge.acceptance;

import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.ProgressStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Executable scenarios for the role matrix in {@code docs/features/authentication.feature}.
 */
class StudioAccessAcceptanceTest extends AcceptanceTestSupport {

    @Test
    @DisplayName("Scenario: 发布者可以进入发布工作台")
    void publisherCanOpenTheStudio() throws Exception {
        String token = tokenFor(fixture.publisher().getEmail());

        mvc.perform(authorized(get("/api/auth/me"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PUBLISHER"));

        mvc.perform(authorized(get("/api/studio/content"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tracks").isNotEmpty())
                .andExpect(jsonPath("$.certifications").isNotEmpty());
    }

    @Test
    @DisplayName("Scenario: 学习者不能进入发布工作台")
    void learnerCannotOpenTheStudio() throws Exception {
        String token = tokenFor(fixture.learner().getEmail());

        mvc.perform(authorized(get("/api/studio/content"), token))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Scenario: 发布者不能查看组织洞察")
    void publisherCannotOpenAdminInsights() throws Exception {
        String token = tokenFor(fixture.publisher().getEmail());

        mvc.perform(authorized(get("/api/admin/stats"), token))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Scenario: 管理员拥有发布与学习能力")
    void administratorCanPublishAndLearn() throws Exception {
        String token = tokenFor(fixture.admin().getEmail());

        mvc.perform(authorized(get("/api/studio/content"), token))
                .andExpect(status().isOk());
        mvc.perform(authorized(get("/api/admin/stats"), token))
                .andExpect(status().isOk());
        mvc.perform(authorized(get("/api/tracks"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isNotEmpty());
        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), token))
                .andExpect(status().isOk());

        completeForAdmin();
        mvc.perform(authorized(post("/api/certifications/" + fixture.certification().getId() + "/attempts"),
                        token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptId").isNotEmpty());
    }

    private void completeForAdmin() {
        Instant now = Instant.now();
        for (Lesson lesson : new Lesson[]{fixture.firstLesson(), fixture.secondLesson()}) {
            progress.save(new LessonProgress(UUID.randomUUID(), fixture.admin().getId(), lesson.getId(),
                    ProgressStatus.COMPLETED, 0, 0, now, now));
        }
    }
}
