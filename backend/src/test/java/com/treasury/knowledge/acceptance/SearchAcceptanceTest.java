package com.treasury.knowledge.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Executable scenarios for {@code docs/features/search.feature}.
 */
class SearchAcceptanceTest extends AcceptanceTestSupport {

    @Test
    @DisplayName("Scenario: 用英文关键词找到课时")
    void findsLessonsByEnglishKeywords() throws Exception {
        JsonNode hits = hits("eve");

        JsonNode lesson = hit(hits, "lesson", "lessonId", fixture.secondLesson().getId().toString());
        assertThat(lesson).isNotNull();
        assertThat(lesson.path("title").asText()).isEqualTo("EVE and NII");
        assertThat(lesson.path("trackName").asText()).isEqualTo("Business Knowledge");
        assertThat(lesson.path("moduleTitle").asText()).isEqualTo("IRRBB Test Module");
    }

    @Test
    @DisplayName("Scenario: 用中文关键词找到内容")
    void findsContentByChineseKeywords() throws Exception {
        JsonNode titleHits = hits("为什么");
        JsonNode titleMatch = hit(titleHits, "lesson", "lessonId", fixture.firstLesson().getId().toString());
        assertThat(titleMatch).isNotNull();
        assertThat(titleMatch.path("titleZh").asText()).isEqualTo("为什么 IRRBB 重要");

        JsonNode contentHits = hits("中文内容");
        JsonNode contentMatch = hit(contentHits, "lesson", "lessonId", fixture.firstLesson().getId().toString());
        assertThat(contentMatch).isNotNull();
        assertThat(contentMatch.path("snippetZh").asText()).contains("中文内容");
    }

    @Test
    @DisplayName("Scenario: 从搜索结果直达内容")
    void returnsNavigationTargetsForEveryResultType() throws Exception {
        JsonNode hits = hits("IRRBB");

        assertThat(hit(hits, "lesson", "lessonId", fixture.firstLesson().getId().toString())).isNotNull();
        assertThat(hit(hits, "module", "moduleId", fixture.module().getId().toString())).isNotNull();
        assertThat(hit(hits, "certification", "certificationId",
                fixture.certification().getId().toString())).isNotNull();
    }

    @Test
    @DisplayName("Scenario: 关键词过短时给出提示")
    void returnsNoHitsForShortOrMissingQueries() throws Exception {
        assertThat(hits("a")).isEmpty();
        assertThat(hits(" ")).isEmpty();

        String token = tokenFor(fixture.learner().getEmail());
        mvc.perform(authorized(get("/api/search"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hits").isEmpty());
    }

    @Test
    @DisplayName("Scenario: 无匹配时给出提示")
    void returnsAnEmptyListWhenNothingMatches() throws Exception {
        assertThat(hits("no-such-content-xyz")).isEmpty();
    }

    @Test
    @DisplayName("Scenario: 搜索结果同时提供中英文，供界面按语言选择")
    void returnsBothLanguagesForTheInterfaceToChoose() throws Exception {
        JsonNode lesson = hit(hits("eve"), "lesson", "lessonId", fixture.secondLesson().getId().toString());

        assertThat(lesson).isNotNull();
        assertThat(lesson.path("title").asText()).isEqualTo("EVE and NII");
        assertThat(lesson.path("titleZh").asText()).isEqualTo("EVE 与 NII");
    }

    private JsonNode hits(String query) throws Exception {
        String token = tokenFor(fixture.learner().getEmail());
        String body = mvc.perform(authorized(get("/api/search").param("q", query), token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).path("hits");
    }

    private static JsonNode hit(JsonNode hits, String type, String idField, String id) {
        for (JsonNode hit : hits) {
            if (type.equals(hit.path("type").asText()) && id.equals(hit.path(idField).asText())) {
                return hit;
            }
        }
        return null;
    }
}
