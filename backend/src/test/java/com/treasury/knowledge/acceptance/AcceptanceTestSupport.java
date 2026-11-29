package com.treasury.knowledge.acceptance;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.catalog.Difficulty;
import com.treasury.knowledge.catalog.LearningModule;
import com.treasury.knowledge.catalog.Lesson;
import com.treasury.knowledge.catalog.LessonRepository;
import com.treasury.knowledge.catalog.ModuleRepository;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionRepository;
import com.treasury.knowledge.catalog.QuestionScope;
import com.treasury.knowledge.catalog.Track;
import com.treasury.knowledge.catalog.TrackRepository;
import com.treasury.knowledge.certification.BadgeRepository;
import com.treasury.knowledge.certification.ExamAnswerRepository;
import com.treasury.knowledge.certification.ExamAttemptQuestionRepository;
import com.treasury.knowledge.certification.ExamAttemptRepository;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.LessonProgressRepository;
import com.treasury.knowledge.progress.ProgressStatus;
import com.treasury.knowledge.user.Role;
import com.treasury.knowledge.user.User;
import com.treasury.knowledge.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
abstract class AcceptanceTestSupport {

    protected static final String PASSWORD = "Passw0rd!";

    @Autowired
    protected MockMvc mvc;
    @Autowired
    protected ObjectMapper objectMapper;
    @Autowired
    protected UserRepository users;
    @Autowired
    protected TrackRepository tracks;
    @Autowired
    protected ModuleRepository modules;
    @Autowired
    protected LessonRepository lessons;
    @Autowired
    protected QuestionRepository questions;
    @Autowired
    protected CertificationRepository certifications;
    @Autowired
    protected LessonProgressRepository progress;
    @Autowired
    protected ExamAttemptRepository attempts;
    @Autowired
    protected ExamAttemptQuestionRepository attemptQuestions;
    @Autowired
    protected ExamAnswerRepository answers;
    @Autowired
    protected BadgeRepository badges;
    @Autowired
    protected PasswordEncoder passwordEncoder;

    protected Fixture fixture;

    @BeforeEach
    void createFixture() {
        String hash = passwordEncoder.encode(PASSWORD);
        User learner = users.save(new User(UUID.randomUUID(), "learner@test.local", "Learner", hash,
                "Treasury", "ALM", "Analyst", Role.LEARNER, Instant.now()));
        User newbie = users.save(new User(UUID.randomUUID(), "newbie@test.local", "Newbie", hash,
                "Treasury", "ALM", "Analyst", Role.LEARNER, Instant.now()));
        User admin = users.save(new User(UUID.randomUUID(), "admin@test.local", "Admin", hash,
                "Treasury", "ALM", "Head", Role.ADMIN, Instant.now()));
        User publisher = users.save(new User(UUID.randomUUID(), "publisher@test.local", "Publisher", hash,
                "Treasury", "ALM", "Content Lead", Role.PUBLISHER, Instant.now()));

        Track track = tracks.save(new Track(UUID.randomUUID(), "test-business", "Business Knowledge",
                "Tagline", "Description", "gold", "landmark", 1, ContentStatus.ACTIVE));
        track.setNameZh("业务知识");
        tracks.save(track);

        LearningModule module = modules.save(new LearningModule(UUID.randomUUID(), track.getId(), "test-irrbb",
                "IRRBB Test Module", "Summary", "Description", "Core", 60, 1, ContentStatus.ACTIVE,
                List.of("Outcome"), List.of(), Instant.now()));
        module.setTitleZh("IRRBB 测试模块");
        modules.save(module);

        Lesson first = lessons.save(new Lesson(UUID.randomUUID(), module.getId(), "Why IRRBB matters",
                "Subtitle", "## English content", null, null, null, null, List.of("Takeaway"),
                10, 1));
        first.setTitleZh("为什么 IRRBB 重要");
        first.setContentMdZh("## 中文内容");
        first.setKeyTakeawaysZh(List.of("要点"));
        lessons.save(first);
        Lesson second = lessons.save(new Lesson(UUID.randomUUID(), module.getId(), "EVE and NII",
                "Subtitle", "## More content", null, null, null, null, List.of("Takeaway 2"),
                12, 2));
        second.setTitleZh("EVE 与 NII");
        second.setContentMdZh("## 更多中文内容");
        lessons.save(second);

        Question practice = new Question(UUID.randomUUID(), QuestionScope.PRACTICE, first.getId(), null,
                "Which lens measures economic value?", options(), List.of("A"), "EVE is a value lens.",
                Difficulty.FOUNDATION, 1);
        practice.setPromptZh("哪个视角衡量经济价值？");
        practice.setExplanationZh("EVE 是价值视角。");
        practice.setOptionsZh(List.of(new AnswerOption("A", "EVE"), new AnswerOption("B", "NII"),
                new AnswerOption("C", "LCR")));
        questions.save(practice);

        Certification certification = certifications.save(new Certification(UUID.randomUUID(), "TEST-IRRBB", "1.0",
                "IRRBB Test Certification", "Description", module.getId(), 80, 10, 25, 12,
                ContentStatus.ACTIVE, LocalDate.now().minusDays(1), null, 1));
        certification.setTitleZh("IRRBB 测试认证");
        certifications.save(certification);

        List<Question> bank = new ArrayList<>();
        for (int index = 1; index <= 12; index++) {
            Question question = new Question(UUID.randomUUID(), QuestionScope.EXAM, null, certification.getId(),
                    "Exam question " + index, options(), List.of("A"), "Explanation " + index,
                    Difficulty.INTERMEDIATE, index);
            question.setSourceLessonId(index % 2 == 0 ? second.getId() : first.getId());
            question.setPromptZh("考试题 " + index);
            question.setExplanationZh("解析 " + index);
            question.setOptionsZh(List.of(new AnswerOption("A", "正确"), new AnswerOption("B", "错误"),
                    new AnswerOption("C", "也不对")));
            bank.add(question);
        }
        questions.saveAll(bank);

        Instant now = Instant.now();
        progress.save(new LessonProgress(UUID.randomUUID(), learner.getId(), first.getId(),
                ProgressStatus.COMPLETED, 1, 1, now, now));
        progress.save(new LessonProgress(UUID.randomUUID(), learner.getId(), second.getId(),
                ProgressStatus.COMPLETED, 0, 0, now, now));

        fixture = new Fixture(learner, newbie, admin, publisher, track, module, first, second, certification, bank);
    }

    protected static List<AnswerOption> options() {
        return List.of(new AnswerOption("A", "Correct"), new AnswerOption("B", "Wrong"),
                new AnswerOption("C", "Also wrong"));
    }

    protected String tokenFor(String email) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD));
        String response = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).path("token").asText();
    }

    protected MockHttpServletRequestBuilder authorized(MockHttpServletRequestBuilder builder, String token) {
        return builder.header("Authorization", "Bearer " + token);
    }

    protected record Fixture(
            User learner,
            User newbie,
            User admin,
            User publisher,
            Track track,
            LearningModule module,
            Lesson firstLesson,
            Lesson secondLesson,
            Certification certification,
            List<Question> bank
    ) {
    }
}
