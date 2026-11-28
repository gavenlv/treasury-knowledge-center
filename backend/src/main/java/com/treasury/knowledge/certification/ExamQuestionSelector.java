package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;

import java.util.List;
import java.util.UUID;

/**
 * Selects and orders the questions presented for an exam attempt.
 */
public interface ExamQuestionSelector {

    List<Question> select(List<Question> questions, UUID attemptId);
}
