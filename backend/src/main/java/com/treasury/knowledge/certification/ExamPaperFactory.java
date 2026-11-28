package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Question;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Builds the paper for an attempt by combining question sampling with per-question option order.
 */
@Component
public class ExamPaperFactory {

    private final ExamQuestionSelector questionSelector;
    private final AnswerOptionShuffler optionShuffler;

    public ExamPaperFactory(ExamQuestionSelector questionSelector, AnswerOptionShuffler optionShuffler) {
        this.questionSelector = questionSelector;
        this.optionShuffler = optionShuffler;
    }

    public ExamPaper create(List<Question> bank, UUID attemptId, int count) {
        List<ExamPaper.QuestionSelection> selections = questionSelector.select(bank, attemptId, count).stream()
                .map(question -> new ExamPaper.QuestionSelection(question, optionShuffler.order(question, attemptId)))
                .toList();
        return new ExamPaper(selections);
    }
}
