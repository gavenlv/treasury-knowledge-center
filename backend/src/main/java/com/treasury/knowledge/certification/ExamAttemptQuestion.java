package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.JsonConverters;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.List;
import java.util.UUID;

/**
 * One question on a persisted exam paper, including the option order shown to the learner.
 */
@Entity
@Table(name = "exam_attempt_questions")
public class ExamAttemptQuestion {

    @Id
    private UUID id;

    @Column(name = "attempt_id", nullable = false)
    private UUID attemptId;

    @Column(name = "question_id", nullable = false)
    private UUID questionId;

    @Column(nullable = false)
    private int position;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "option_order_text", nullable = false)
    private List<String> optionOrder;

    protected ExamAttemptQuestion() {
    }

    public ExamAttemptQuestion(UUID id, UUID attemptId, UUID questionId, int position, List<String> optionOrder) {
        this.id = id;
        this.attemptId = attemptId;
        this.questionId = questionId;
        this.position = position;
        this.optionOrder = List.copyOf(optionOrder);
    }

    public UUID getId() {
        return id;
    }

    public UUID getAttemptId() {
        return attemptId;
    }

    public UUID getQuestionId() {
        return questionId;
    }

    public int getPosition() {
        return position;
    }

    public List<String> getOptionOrder() {
        return optionOrder;
    }
}
