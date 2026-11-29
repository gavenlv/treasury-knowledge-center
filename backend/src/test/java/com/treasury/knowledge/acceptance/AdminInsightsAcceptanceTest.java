package com.treasury.knowledge.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import com.treasury.knowledge.certification.Badge;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Executable scenarios for {@code docs/features/admin-insights.feature}.
 */
class AdminInsightsAcceptanceTest extends AcceptanceTestSupport {

    @Test
    @DisplayName("Scenario: 查看整体认证情况")
    void showsOrganisationWideCertificationMetrics() throws Exception {
        submitPassedExam(tokenFor(fixture.learner().getEmail()));

        JsonNode stats = stats(null);

        assertThat(stats.path("kpis").path("learners").asInt()).isEqualTo(2);
        assertThat(stats.path("kpis").path("activeBadges").asInt()).isEqualTo(1);
        assertThat(stats.path("kpis").path("certifiedLearners").asInt()).isEqualTo(1);
        assertThat(stats.path("kpis").path("totalAttempts").asInt()).isEqualTo(1);
        assertThat(stats.path("kpis").path("passRate").asInt()).isEqualTo(100);

        assertThat(stats.path("groups").size()).isEqualTo(1);
        JsonNode group = stats.path("groups").get(0);
        assertThat(group.path("department").asText()).isEqualTo("Treasury");
        assertThat(group.path("team").asText()).isEqualTo("ALM");
        assertThat(group.path("learners").asInt()).isEqualTo(2);
        assertThat(group.path("attempts").asInt()).isEqualTo(1);
        assertThat(group.path("passRate").asInt()).isEqualTo(100);
    }

    @Test
    @DisplayName("Scenario: 按部门筛选统计")
    void scopesStatisticsToTheSelectedDepartment() throws Exception {
        JsonNode treasury = stats("Treasury");
        assertThat(treasury.path("kpis").path("learners").asInt()).isEqualTo(2);
        assertThat(treasury.path("groups").size()).isEqualTo(1);

        JsonNode risk = stats("Risk");
        assertThat(risk.path("kpis").path("learners").asInt()).isZero();
        assertThat(risk.path("groups").isEmpty()).isTrue();
        assertThat(risk.path("recentAttempts").isEmpty()).isTrue();

        assertThat(risk.path("departments").toString()).contains("Treasury");
    }

    @Test
    @DisplayName("Scenario: 查看最近的考试记录")
    void listsRecentExamsAfterASubmission() throws Exception {
        submitPassedExam(tokenFor(fixture.learner().getEmail()));

        JsonNode recent = stats(null).path("recentAttempts");

        assertThat(recent.size()).isEqualTo(1);
        JsonNode attempt = recent.get(0);
        assertThat(attempt.path("userName").asText()).isEqualTo("Learner");
        assertThat(attempt.path("department").asText()).isEqualTo("Treasury");
        assertThat(attempt.path("team").asText()).isEqualTo("ALM");
        assertThat(attempt.path("certificationTitle").asText()).isEqualTo("IRRBB Test Certification");
        assertThat(attempt.path("score").asInt()).isEqualTo(100);
        assertThat(attempt.path("passed").asBoolean()).isTrue();
        assertThat(attempt.path("submittedAt").asText()).isNotBlank();
    }

    @Test
    @DisplayName("Scenario: 查看临期徽章名单")
    void listsBadgesExpiringWithinSixtyDays() throws Exception {
        Instant now = Instant.now();
        badges.save(new Badge(UUID.randomUUID(), fixture.learner().getId(),
                fixture.certification().getId(), fixture.certification().getCode(),
                fixture.certification().getTitle(), fixture.certification().getVersion(),
                fixture.module().getTitle(), fixture.track().getCode(), 100,
                now, now.plus(30, ChronoUnit.DAYS)));

        JsonNode stats = stats(null);

        assertThat(stats.path("kpis").path("expiringSoon").asInt()).isEqualTo(1);
        JsonNode expiring = stats.path("expiringSoon");
        assertThat(expiring.size()).isEqualTo(1);
        assertThat(expiring.get(0).path("userName").asText()).isEqualTo("Learner");
        assertThat(expiring.get(0).path("certificationTitle").asText()).isEqualTo("IRRBB Test Certification");
        assertThat(expiring.get(0).path("certificationTitleZh").asText()).isEqualTo("IRRBB 测试认证");
        assertThat(expiring.get(0).path("daysLeft").asLong()).isBetween(29L, 30L);
    }

    @Test
    @DisplayName("Scenario: 管理员切换到中文时认证名称也随之切换")
    void exposesChineseCertificationTitles() throws Exception {
        submitPassedExam(tokenFor(fixture.learner().getEmail()));

        JsonNode stats = stats(null);

        assertThat(stats.path("recentAttempts").get(0).path("certificationTitleZh").asText())
                .isEqualTo("IRRBB 测试认证");
    }

    private JsonNode stats(String department) throws Exception {
        String token = tokenFor(fixture.admin().getEmail());
        var request = get("/api/admin/stats");
        if (department != null) {
            request = request.param("department", department);
        }
        String body = mvc.perform(authorized(request, token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body);
    }

    private void submitPassedExam(String token) throws Exception {
        String startBody = mvc.perform(authorized(
                        post("/api/certifications/" + fixture.certification().getId() + "/attempts"), token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String attemptId = objectMapper.readTree(startBody).path("attemptId").asText();

        String runnerBody = mvc.perform(authorized(get("/api/attempts/" + attemptId), token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode runner = objectMapper.readTree(runnerBody);

        List<Map<String, Object>> answers = new ArrayList<>();
        runner.path("questions").forEach(question -> {
            Map<String, Object> answer = new LinkedHashMap<>();
            answer.put("questionId", question.path("id").asText());
            answer.put("selected", List.of("A"));
            answers.add(answer);
        });

        mvc.perform(authorized(post("/api/attempts/" + attemptId + "/submit"), token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("answers", answers))))
                .andExpect(status().isOk());
    }
}
