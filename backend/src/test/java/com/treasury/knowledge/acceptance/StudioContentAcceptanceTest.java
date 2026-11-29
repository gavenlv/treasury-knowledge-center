package com.treasury.knowledge.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Executable scenarios for {@code docs/features/content-publishing.feature}.
 */
class StudioContentAcceptanceTest extends AcceptanceTestSupport {

    @Test
    @DisplayName("Scenario: 发布者编辑已发布课时")
    void publisherEditsALessonAndLearnersSeeIt() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());
        String learner = tokenFor(fixture.learner().getEmail());

        mvc.perform(authorized(patch("/api/studio/lessons/" + fixture.firstLesson().getId()), publisher)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Updated IRRBB lesson","contentMd":"## Updated body"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated IRRBB lesson"));

        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), learner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated IRRBB lesson"))
                .andExpect(jsonPath("$.contentMd").value("## Updated body"));
    }

    @Test
    @DisplayName("Scenario: 草稿课时对学习者不可见")
    void draftLessonsAreHiddenFromLearners() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());
        String learner = tokenFor(fixture.learner().getEmail());

        setStatus(publisher, "lessons", fixture.firstLesson().getId(), "DRAFT");

        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), learner))
                .andExpect(status().isNotFound());

        JsonNode module = body(authorized(get("/api/modules/" + fixture.module().getId()), learner), 200);
        assertThat(module.path("lessons").toString()).doesNotContain(fixture.firstLesson().getId().toString());

        JsonNode search = body(authorized(get("/api/search").param("q", "Why IRRBB"), learner), 200);
        assertThat(search.path("hits").toString()).doesNotContain(fixture.firstLesson().getId().toString());

        JsonNode studio = body(authorized(get("/api/studio/content"), publisher), 200);
        assertThat(studio.toString()).contains(fixture.firstLesson().getId().toString());
        assertThat(studio.toString()).contains("DRAFT");
    }

    @Test
    @DisplayName("Scenario: 发布课时后学习者可见")
    void publishingALessonMakesItVisibleAgain() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());
        String learner = tokenFor(fixture.learner().getEmail());

        setStatus(publisher, "lessons", fixture.firstLesson().getId(), "DRAFT");
        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), learner))
                .andExpect(status().isNotFound());

        setStatus(publisher, "lessons", fixture.firstLesson().getId(), "ACTIVE");

        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), learner))
                .andExpect(status().isOk());

        JsonNode search = body(authorized(get("/api/search").param("q", "Why IRRBB"), learner), 200);
        assertThat(search.path("hits").toString()).contains(fixture.firstLesson().getId().toString());
    }

    @Test
    @DisplayName("Scenario: 下架课时后学习者不可见")
    void retiringALessonHidesIt() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());
        String learner = tokenFor(fixture.learner().getEmail());

        setStatus(publisher, "lessons", fixture.secondLesson().getId(), "RETIRED");

        mvc.perform(authorized(get("/api/lessons/" + fixture.secondLesson().getId()), learner))
                .andExpect(status().isNotFound());

        JsonNode search = body(authorized(get("/api/search").param("q", "EVE and NII"), learner), 200);
        assertThat(search.path("hits").toString()).doesNotContain(fixture.secondLesson().getId().toString());
    }

    @Test
    @DisplayName("Scenario: 管理员可以发布内容")
    void administratorCanPublishLessons() throws Exception {
        String admin = tokenFor(fixture.admin().getEmail());
        String learner = tokenFor(fixture.learner().getEmail());

        setStatus(admin, "lessons", fixture.firstLesson().getId(), "DRAFT");
        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), learner))
                .andExpect(status().isNotFound());

        setStatus(admin, "lessons", fixture.firstLesson().getId(), "ACTIVE");
        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), learner))
                .andExpect(status().isOk());
    }

    private void setStatus(String token, String resource, java.util.UUID id, String status) throws Exception {
        mvc.perform(authorized(patch("/api/studio/" + resource + "/" + id + "/status"), token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"" + status + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(status));
    }

    private JsonNode body(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
                          int expectedStatus) throws Exception {
        String payload = mvc.perform(request)
                .andExpect(status().is(expectedStatus))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(payload);
    }
}
