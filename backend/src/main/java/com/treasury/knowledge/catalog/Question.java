package com.treasury.knowledge.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "questions")
public class Question {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuestionScope scope;

    @Column(name = "lesson_id")
    private UUID lessonId;

    @Column(name = "certification_id")
    private UUID certificationId;

    @Column(name = "source_lesson_id")
    private UUID sourceLessonId;

    @Column(nullable = false)
    private String prompt;

    @Convert(converter = JsonConverters.OptionListConverter.class)
    @Column(name = "options_text", nullable = false)
    private List<AnswerOption> options;

    @Convert(converter = JsonConverters.StringListConverter.class)
    @Column(name = "correct_text", nullable = false)
    private List<String> correctOptions;

    private String explanation;

    @Column(name = "prompt_zh")
    private String promptZh;

    @Convert(converter = JsonConverters.OptionListConverter.class)
    @Column(name = "options_zh_text")
    private List<AnswerOption> optionsZh;

    @Column(name = "explanation_zh")
    private String explanationZh;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected Question() {
    }

    public Question(UUID id, QuestionScope scope, UUID lessonId, UUID certificationId, String prompt,
                    List<AnswerOption> options, List<String> correctOptions, String explanation,
                    Difficulty difficulty, int sortOrder) {
        this.id = id;
        this.scope = scope;
        this.lessonId = lessonId;
        this.certificationId = certificationId;
        this.prompt = prompt;
        this.options = options;
        this.correctOptions = correctOptions;
        this.explanation = explanation;
        this.difficulty = difficulty;
        this.sortOrder = sortOrder;
    }

    public UUID getId() {
        return id;
    }

    public QuestionScope getScope() {
        return scope;
    }

    public UUID getLessonId() {
        return lessonId;
    }

    public UUID getCertificationId() {
        return certificationId;
    }

    public UUID getSourceLessonId() {
        return sourceLessonId;
    }

    public void setSourceLessonId(UUID sourceLessonId) {
        this.sourceLessonId = sourceLessonId;
    }

    public String getPrompt() {
        return prompt;
    }

    public List<AnswerOption> getOptions() {
        return options;
    }

    public List<String> getCorrectOptions() {
        return correctOptions;
    }

    public String getExplanation() {
        return explanation;
    }

    public Difficulty getDifficulty() {
        return difficulty;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public String getPromptZh() {
        return promptZh;
    }

    public void setPrompt(String prompt) {
        this.prompt = prompt;
    }

    public void setOptions(List<AnswerOption> options) {
        this.options = options;
    }

    public void setCorrectOptions(List<String> correctOptions) {
        this.correctOptions = correctOptions;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public void setDifficulty(Difficulty difficulty) {
        this.difficulty = difficulty;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public void setPromptZh(String promptZh) {
        this.promptZh = promptZh;
    }

    public List<AnswerOption> getOptionsZh() {
        return optionsZh;
    }

    public void setOptionsZh(List<AnswerOption> optionsZh) {
        this.optionsZh = optionsZh;
    }

    public String getExplanationZh() {
        return explanationZh;
    }

    public void setExplanationZh(String explanationZh) {
        this.explanationZh = explanationZh;
    }
}
