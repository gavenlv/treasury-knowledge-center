package com.treasury.knowledge.acceptance;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Executable validation scenarios for {@code docs/features/content-publishing.feature}.
 */
class StudioValidationAcceptanceTest extends AcceptanceTestSupport {

    @Test
    @DisplayName("Scenario: 课程代码必须唯一")
    void duplicateTrackCodeIsRejected() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());

        mvc.perform(json(post("/api/studio/tracks"), publisher, """
                        {"code":"test-business","name":"Duplicate"}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Scenario: 发布课时需要完整内容")
    void publishingAnEmptyLessonIsRejected() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());
        JsonNode created = body(json(post("/api/studio/modules/" + fixture.module().getId() + "/lessons"),
                publisher, """
                        {"title":"Incomplete draft","contentMd":""}
                        """), 200);

        mvc.perform(json(patch("/api/studio/lessons/" + created.path("id").asText() + "/status"),
                        publisher, """
                                {"status":"ACTIVE"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Scenario: 发布认证需要足够的题库")
    void publishingACertificationWithoutEnoughQuestionsIsRejected() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());

        mvc.perform(json(patch("/api/studio/certifications/" + fixture.certification().getId()),
                        publisher, """
                                {"questionCount":20}
                                """))
                .andExpect(status().isOk());

        mvc.perform(json(patch("/api/studio/certifications/" + fixture.certification().getId() + "/status"),
                        publisher, """
                                {"status":"ACTIVE"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Scenario: 题目必须可判定")
    void questionsNeedAtLeastTwoOptionsAndValidAnswers() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());
        String path = "/api/studio/certifications/" + fixture.certification().getId() + "/questions";

        mvc.perform(json(post(path), publisher, """
                        {"prompt":"Only one option","options":[{"id":"A","text":"One"}],"correctOptions":["A"]}
                        """))
                .andExpect(status().isBadRequest());

        mvc.perform(json(post(path), publisher, """
                        {"prompt":"Answer missing","options":[{"id":"A","text":"One"},{"id":"B","text":"Two"}],
                         "correctOptions":["C"]}
                        """))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Scenario: 新认证补足题目后可以发布")
    void aNewCertificationCanBePublishedOnceItsBankIsComplete() throws Exception {
        String publisher = tokenFor(fixture.publisher().getEmail());

        JsonNode created = body(json(post("/api/studio/certifications"), publisher, """
                        {"code":"NEW-CERT","version":"1.0","title":"New certification",
                         "moduleId":"%s","questionCount":1,"passScore":80}
                        """.formatted(fixture.module().getId())), 200);
        String certificationId = created.path("id").asText();

        mvc.perform(json(post("/api/studio/certifications/" + certificationId + "/questions"), publisher, """
                        {"prompt":"Capital question","options":[{"id":"A","text":"Right"},{"id":"B","text":"Wrong"}],
                         "correctOptions":["A"],"difficulty":"INTERMEDIATE"}
                        """))
                .andExpect(status().isOk());

        mvc.perform(json(patch("/api/studio/certifications/" + certificationId + "/status"), publisher, """
                        {"status":"ACTIVE"}
                        """))
                .andExpect(status().isOk());
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder builder, String token, String body) {
        return authorized(builder, token).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private JsonNode body(MockHttpServletRequestBuilder request, int expectedStatus) throws Exception {
        String payload = mvc.perform(request)
                .andExpect(status().is(expectedStatus))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(payload);
    }
}
