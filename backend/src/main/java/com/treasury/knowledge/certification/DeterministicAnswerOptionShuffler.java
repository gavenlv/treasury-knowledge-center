package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.AnswerOption;
import com.treasury.knowledge.catalog.Question;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;
import java.util.UUID;

/**
 * Shuffles options deterministically per attempt and question, so the order is stable across
 * refreshes but differs between attempts.
 */
@Component
public class DeterministicAnswerOptionShuffler implements AnswerOptionShuffler {

    @Override
    public List<String> order(Question question, UUID attemptId) {
        List<String> ids = new ArrayList<>();
        for (AnswerOption option : question.getOptions()) {
            ids.add(option.id());
        }
        Collections.shuffle(ids, new Random(seed(attemptId, question.getId())));
        return List.copyOf(ids);
    }

    private static long seed(UUID attemptId, UUID questionId) {
        return attemptId.getMostSignificantBits() * 31L
                + attemptId.getLeastSignificantBits()
                + questionId.getMostSignificantBits() * 17L
                + questionId.getLeastSignificantBits();
    }
}
