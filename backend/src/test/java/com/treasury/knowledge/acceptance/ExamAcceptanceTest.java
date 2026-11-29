package com.treasury.knowledge.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.certification.Badge;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExamAcceptanceTest extends AcceptanceTestSupport {

    @Test
    void drawsAQuestionSubsetWithStableOptionOrderAndGradesThePaper() throws Exception {
        String token = tokenFor(fixture.learner().getEmail());

        String startBody = mvc.perform(authorized(
                        post("/api/certifications/" + fixture.certification().getId() + "/attempts"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionCount").value(10))
                .andReturn().getResponse().getContentAsString();
        String attemptId = objectMapper.readTree(startBody).path("attemptId").asText();

        JsonNode firstRun = getRunner(attemptId, token);
        JsonNode secondRun = getRunner(attemptId, token);

        assertThat(firstRun.path("questions").size()).isEqualTo(10);
        assertThat(questionIds(firstRun)).isEqualTo(questionIds(secondRun));
        assertThat(optionOrders(firstRun)).isEqualTo(optionOrders(secondRun));
        assertThat(questionIds(firstRun)).isSubsetOf(bankIds());
        for (JsonNode question : firstRun.path("questions")) {
            assertThat(question.path("source").path("lessonId").asText()).isNotBlank();
            assertThat(question.path("source").path("moduleId").asText()).isNotBlank();
        }

        String submitBody = objectMapper.writeValueAsString(Map.of("answers", correctAnswers(firstRun)));
        String resultBody = mvc.perform(authorized(post("/api/attempts/" + attemptId + "/submit"), token)
                        .contentType(MediaType.APPLICATION_JSON).content(submitBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(100))
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.questionCount").value(10))
                .andExpect(jsonPath("$.badge").exists())
                .andReturn().getResponse().getContentAsString();

        assertThat(objectMapper.readTree(resultBody).path("results").size()).isEqualTo(10);

        mvc.perform(authorized(get("/api/attempts/" + attemptId + "/result"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(100))
                .andExpect(jsonPath("$.results.length()").value(10));

        mvc.perform(authorized(get("/api/me/badges"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("ACTIVE"));
    }

    @Test
    @DisplayName("Scenario: 旧版本徽章在中文界面沿用当前版本的中文名称")
    void returnsChineseTitleForBadgesPinnedToAnOlderVersion() throws Exception {
        Certification older = certifications.save(new Certification(UUID.randomUUID(), "TEST-IRRBB", "0.9",
                "IRRBB Test Certification", "Description", fixture.module().getId(), 80, 10, 25, 12,
                ContentStatus.ACTIVE, LocalDate.now().minusYears(2), LocalDate.now().minusYears(1), 0));
        Instant now = Instant.now();
        badges.save(new Badge(UUID.randomUUID(), fixture.learner().getId(), older.getId(), older.getCode(),
                older.getTitle(), older.getVersion(), fixture.module().getTitle(), fixture.track().getCode(), 100,
                now, now.plus(365, ChronoUnit.DAYS)));

        String body = mvc.perform(authorized(get("/api/me/badges"), tokenFor(fixture.learner().getEmail())))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        JsonNode badge = objectMapper.readTree(body).get(0);
        assertThat(badge.path("certificationTitle").asText()).isEqualTo("IRRBB Test Certification");
        assertThat(badge.path("certificationTitleZh").asText()).isEqualTo("IRRBB 测试认证");
    }

    @Test
    void refusesToStartWhenPrerequisitesAreIncomplete() throws Exception {
        String token = tokenFor(fixture.newbie().getEmail());

        mvc.perform(authorized(
                        post("/api/certifications/" + fixture.certification().getId() + "/attempts"), token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("prerequisites_incomplete"));
    }

    @Test
    void hidesAttemptsFromOtherUsers() throws Exception {
        String learner = tokenFor(fixture.learner().getEmail());
        String admin = tokenFor(fixture.admin().getEmail());
        String startBody = mvc.perform(authorized(
                        post("/api/certifications/" + fixture.certification().getId() + "/attempts"), learner))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String attemptId = objectMapper.readTree(startBody).path("attemptId").asText();

        mvc.perform(authorized(get("/api/attempts/" + attemptId), admin))
                .andExpect(status().isNotFound());
    }

    private JsonNode getRunner(String attemptId, String token) throws Exception {
        String body = mvc.perform(authorized(get("/api/attempts/" + attemptId), token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body);
    }

    private static List<String> questionIds(JsonNode runner) {
        List<String> ids = new ArrayList<>();
        runner.path("questions").forEach(question -> ids.add(question.path("id").asText()));
        return ids;
    }

    private static List<List<String>> optionOrders(JsonNode runner) {
        List<List<String>> orders = new ArrayList<>();
        runner.path("questions").forEach(question -> {
            List<String> ids = new ArrayList<>();
            question.path("options").forEach(option -> ids.add(option.path("id").asText()));
            orders.add(ids);
        });
        return orders;
    }

    private List<String> bankIds() {
        return fixture.bank().stream().map(question -> question.getId().toString()).toList();
    }

    private static List<Map<String, Object>> correctAnswers(JsonNode runner) {
        List<Map<String, Object>> answers = new ArrayList<>();
        runner.path("questions").forEach(question -> {
            Map<String, Object> answer = new LinkedHashMap<>();
            answer.put("questionId", question.path("id").asText());
            answer.put("selected", List.of("A"));
            answers.add(answer);
        });
        return answers;
    }
}
