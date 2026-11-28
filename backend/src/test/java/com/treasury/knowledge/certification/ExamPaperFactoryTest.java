package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Difficulty;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionScope;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ExamPaperFactoryTest {

    private final ExamPaperFactory factory = new ExamPaperFactory(
            new DeterministicExamQuestionSelector(), new DeterministicAnswerOptionShuffler());

    @Test
    void buildsAPaperWithSampledQuestionsAndOrderedOptions() {
        List<Question> bank = bank(12);
        UUID attemptId = UUID.randomUUID();

        ExamPaper paper = factory.create(bank, attemptId, 8);

        assertThat(paper.questions()).hasSize(8);
        for (ExamPaper.QuestionSelection selection : paper.questions()) {
            assertThat(selection.optionOrder()).hasSize(3);
            assertThat(Set.copyOf(selection.optionOrder())).isEqualTo(Set.of("A", "B", "C"));
        }
    }

    @Test
    void producesStablePapersPerAttempt() {
        List<Question> bank = bank(12);
        UUID attemptId = UUID.randomUUID();

        ExamPaper first = factory.create(bank, attemptId, 8);
        ExamPaper second = factory.create(bank, attemptId, 8);

        assertThat(first.questions().stream().map(item -> item.question().getId()).toList())
                .isEqualTo(second.questions().stream().map(item -> item.question().getId()).toList());
        assertThat(first.questions().stream().map(ExamPaper.QuestionSelection::optionOrder).toList())
                .isEqualTo(second.questions().stream().map(ExamPaper.QuestionSelection::optionOrder).toList());
    }

    private static List<Question> bank(int size) {
        List<Question> questions = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            questions.add(new Question(UUID.randomUUID(), QuestionScope.EXAM, null, UUID.randomUUID(),
                    "Question " + i,
                    List.of(new AnswerOption("A", "One"), new AnswerOption("B", "Two"),
                            new AnswerOption("C", "Three")),
                    List.of("A"), "Because", Difficulty.FOUNDATION, i + 1));
        }
        return questions;
    }
}
