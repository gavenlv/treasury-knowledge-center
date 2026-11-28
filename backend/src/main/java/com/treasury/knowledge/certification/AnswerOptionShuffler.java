package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;

import java.util.List;
import java.util.UUID;

/**
 * Produces the display order of a question's answer options for one attempt.
 * Option identifiers stay stable, so grading is unaffected by the shuffling.
 */
public interface AnswerOptionShuffler {

    List<String> order(Question question, UUID attemptId);
}
