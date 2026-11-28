package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Difficulty;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionScope;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class DeterministicExamQuestionSelectorTest {

    private final DeterministicExamQuestionSelector selector = new DeterministicExamQuestionSelector();

    @Test
    void samplesTheRequestedNumberOfQuestionsFromTheBank() {
        List<Question> bank = bank(15);
        UUID attemptId = UUID.randomUUID();

        List<Question> selected = selector.select(bank, attemptId, 10);

        assertThat(selected).hasSize(10);
        assertThat(selected).doesNotHaveDuplicates();
        assertThat(bank).containsAll(selected);
    }

    @Test
    void returnsTheSamePaperForTheSameAttempt() {
        List<Question> bank = bank(15);
        UUID attemptId = UUID.fromString("11111111-1111-1111-1111-111111111111");

        List<Question> first = selector.select(bank, attemptId, 10);
        List<Question> second = selector.select(bank, attemptId, 10);

        assertThat(ids(first)).isEqualTo(ids(second));
    }

    @Test
    void drawsDifferentPapersAcrossAttempts() {
        List<Question> bank = bank(15);

        List<List<UUID>> papers = new ArrayList<>();
        for (String attempt : List.of("11111111-1111-1111-1111-111111111111",
                "22222222-2222-2222-2222-222222222222",
                "33333333-3333-3333-3333-333333333333",
                "44444444-4444-4444-4444-444444444444")) {
            papers.add(ids(selector.select(bank, UUID.fromString(attempt), 10)));
        }

        assertThat(papers.stream().distinct().count()).isGreaterThan(1);
    }

    @Test
    void returnsTheWholeBankWhenAskedForMoreThanAvailable() {
        List<Question> bank = bank(4);

        List<Question> selected = selector.select(bank, UUID.randomUUID(), 10);

        assertThat(selected).hasSize(4);
        assertThat(bank).containsAll(selected);
    }

    @Test
    void handlesEmptyBankAndNonPositiveCount() {
        assertThat(selector.select(List.of(), UUID.randomUUID(), 10)).isEmpty();
        assertThat(selector.select(bank(5), UUID.randomUUID(), 0)).isEmpty();
        assertThat(selector.select(bank(5), UUID.randomUUID(), -1)).isEmpty();
    }

    private static List<Question> bank(int size) {
        List<Question> questions = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            questions.add(new Question(UUID.randomUUID(), QuestionScope.EXAM, null, UUID.randomUUID(),
                    "Question " + i, List.of(new AnswerOption("A", "One"), new AnswerOption("B", "Two")),
                    List.of("A"), "Because", Difficulty.FOUNDATION, i + 1));
        }
        return questions;
    }

    private static List<UUID> ids(List<Question> questions) {
        return questions.stream().map(Question::getId).toList();
    }
}
