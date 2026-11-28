package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;

import java.util.List;

/**
 * The immutable paper used by one attempt: the sampled questions in the order the learner sees
 * them, plus the option order for each question.
 */
public record ExamPaper(List<QuestionSelection> questions) {

    public ExamPaper {
        questions = List.copyOf(questions);
    }

    public record QuestionSelection(Question question, List<String> optionOrder) {
        public QuestionSelection {
            optionOrder = List.copyOf(optionOrder);
        }
    }
}
