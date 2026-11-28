package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;

import java.util.List;
import java.util.UUID;

/**
 * Chooses the questions for one attempt out of the certification question bank.
 */
public interface ExamQuestionSelector {

    List<Question> select(List<Question> bank, UUID attemptId, int count);
}
