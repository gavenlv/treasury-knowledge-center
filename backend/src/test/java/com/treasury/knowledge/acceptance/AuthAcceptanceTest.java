package com.treasury.knowledge.acceptance;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthAcceptanceTest extends AcceptanceTestSupport {

    @Test
    void logsInAndReturnsTheCurrentUser() throws Exception {
        String token = tokenFor(fixture.learner().getEmail());

        mvc.perform(authorized(get("/api/auth/me"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("learner@test.local"))
                .andExpect(jsonPath("$.role").value("LEARNER"));
    }

    @Test
    void rejectsWrongCredentialsWithoutLeakingWhichPartFailed() throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("email", fixture.learner().getEmail(),
                "password", "wrong-password"));

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("invalid_credentials"));
    }

    @Test
    void protectsApiResources() throws Exception {
        mvc.perform(get("/api/tracks")).andExpect(status().isUnauthorized());
    }

    @Test
    void restrictsAdminEndpointsToAdmins() throws Exception {
        String learner = tokenFor(fixture.learner().getEmail());
        String admin = tokenFor(fixture.admin().getEmail());

        mvc.perform(authorized(get("/api/admin/stats"), learner))
                .andExpect(status().isForbidden());
        mvc.perform(authorized(get("/api/admin/stats"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis").exists());
    }
}
