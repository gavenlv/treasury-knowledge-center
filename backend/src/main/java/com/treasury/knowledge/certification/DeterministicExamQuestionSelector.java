package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;
import java.util.UUID;

/**
 * Deterministic sample: the same attempt always receives the same subset and order, so a page
 * refresh does not reshuffle questions, while different attempts draw different combinations.
 */
@Component
public class DeterministicExamQuestionSelector implements ExamQuestionSelector {

    @Override
    public List<Question> select(List<Question> bank, UUID attemptId, int count) {
        if (bank == null || bank.isEmpty() || count <= 0) {
            return List.of();
        }
        List<Question> shuffled = new ArrayList<>(bank);
        Collections.shuffle(shuffled, new Random(attemptSeed(attemptId)));
        int size = Math.min(count, shuffled.size());
        return List.copyOf(shuffled.subList(0, size));
    }

    private static long attemptSeed(UUID attemptId) {
        return attemptId.getMostSignificantBits() * 31L + attemptId.getLeastSignificantBits();
    }
}
