package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Difficulty;
import com.treasury.knowledge.catalog.Question;
import com.treasury.knowledge.catalog.QuestionScope;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class DeterministicAnswerOptionShufflerTest {

    private final DeterministicAnswerOptionShuffler shuffler = new DeterministicAnswerOptionShuffler();

    @Test
    void returnsEveryOptionExactlyOnce() {
        Question question = question();

        List<String> order = shuffler.order(question, UUID.randomUUID());

        assertThat(order).hasSize(4);
        assertThat(Set.copyOf(order)).isEqualTo(Set.of("A", "B", "C", "D"));
    }

    @Test
    void keepsTheOrderStableForTheSameAttempt() {
        Question question = question();
        UUID attemptId = UUID.randomUUID();

        assertThat(shuffler.order(question, attemptId)).isEqualTo(shuffler.order(question, attemptId));
    }

    @Test
    void variesTheOrderAcrossAttempts() {
        Question question = question();

        Set<List<String>> orders = IntStream.range(0, 6)
                .mapToObj(index -> shuffler.order(question, UUID.randomUUID()))
                .collect(Collectors.toSet());

        assertThat(orders).hasSizeGreaterThan(1);
    }

    private static Question question() {
        return new Question(UUID.randomUUID(), QuestionScope.EXAM, null, UUID.randomUUID(), "Prompt",
                List.of(new AnswerOption("A", "One"), new AnswerOption("B", "Two"),
                        new AnswerOption("C", "Three"), new AnswerOption("D", "Four")),
                List.of("A"), "Because", Difficulty.INTERMEDIATE, 1);
    }
}
