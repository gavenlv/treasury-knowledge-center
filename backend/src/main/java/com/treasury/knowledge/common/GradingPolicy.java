package com.treasury.knowledge.common;

import java.util.List;

/**
 * Contract for practice and exam scoring. Implementations decide how partially correct
 * multi-select answers are treated.
 */
public interface GradingPolicy {

    boolean isCorrect(List<String> selected, List<String> correctOptions);

    int scorePercent(int correctCount, int total);
}
