package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.JsonConverters;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "exam_answers")
public class ExamAnswer {

    @Id
    private UUID id;

    @Column(name = "attempt_id", nullable = false)
    private UUID attemptId;

    @Column(name = "question_id", nullable = false)
    private UUID questionId;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "selected_text", nullable = false)
    private List<String> selected;

    @Column(nullable = false)
    private boolean correct;

    protected ExamAnswer() {
    }

    public ExamAnswer(UUID id, UUID attemptId, UUID questionId, List<String> selected, boolean correct) {
        this.id = id;
        this.attemptId = attemptId;
        this.questionId = questionId;
        this.selected = selected;
        this.correct = correct;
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

    public List<String> getSelected() {
        return selected;
    }

    public boolean isCorrect() {
        return correct;
    }
}
