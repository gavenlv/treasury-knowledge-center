package com.treasury.knowledge.acceptance;

import com.treasury.knowledge.catalog.Question;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LearningAcceptanceTest extends AcceptanceTestSupport {

    @Test
    void exposesTracksModulesAndBilingualLessonContent() throws Exception {
        String token = tokenFor(fixture.learner().getEmail());

        mvc.perform(authorized(get("/api/tracks/test-business"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.track.nameZh").value("业务知识"))
                .andExpect(jsonPath("$.modules[0].titleZh").value("IRRBB 测试模块"));

        mvc.perform(authorized(get("/api/lessons/" + fixture.firstLesson().getId()), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titleZh").value("为什么 IRRBB 重要"))
                .andExpect(jsonPath("$.contentMdZh").value("## 中文内容"))
                .andExpect(jsonPath("$.practiceQuestions[0].promptZh").value("哪个视角衡量经济价值？"))
                .andExpect(jsonPath("$.practiceQuestions[0].options[0].textZh").value("EVE"));
    }

    @Test
    void gradesPracticeAndOnlyThenAllowsCompletion() throws Exception {
        String token = tokenFor(fixture.learner().getEmail());
        Question practice = questions.findByLessonIdOrderBySortOrderAsc(fixture.firstLesson().getId()).get(0);
        String answers = objectMapper.writeValueAsString(Map.of("answers",
                List.of(Map.of("questionId", practice.getId().toString(), "selected", List.of("A")))));

        mvc.perform(authorized(post("/api/lessons/" + fixture.firstLesson().getId() + "/practice/check"), token)
                        .contentType(MediaType.APPLICATION_JSON).content(answers))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(1))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.allCorrect").value(true));

        mvc.perform(authorized(post("/api/lessons/" + fixture.firstLesson().getId() + "/complete"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));
    }

    @Test
    void blocksCompletionWhenTheKnowledgeCheckHasNotBeenPassed() throws Exception {
        String token = tokenFor(fixture.newbie().getEmail());

        mvc.perform(authorized(post("/api/lessons/" + fixture.firstLesson().getId() + "/complete"), token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("practice_incomplete"));
    }
}
