package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;
import java.util.UUID;

/**
 * Deterministic shuffle: the same attempt always sees the same order, so a page refresh
 * does not reshuffle questions, while different attempts get different orderings.
 */
@Component
public class DeterministicExamQuestionSelector implements ExamQuestionSelector {

    @Override
    public List<Question> select(List<Question> questions, UUID attemptId) {
        List<Question> ordered = new ArrayList<>(questions);
        Collections.shuffle(ordered, new Random(attemptId.getMostSignificantBits()));
        return ordered;
    }
}
