package com.treasury.knowledge.common;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Strict all-or-nothing grading: a question is correct only when the selected set
 * exactly matches the correct set. Partial matches score zero.
 */
@Component
public class AllOrNothingGradingPolicy implements GradingPolicy {

    @Override
    public boolean isCorrect(List<String> selected, List<String> correctOptions) {
        if (selected == null || selected.isEmpty() || correctOptions == null) {
            return false;
        }
        Set<String> selectedSet = selected.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        Set<String> correctSet = correctOptions.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        return !correctSet.isEmpty() && selectedSet.equals(correctSet);
    }

    @Override
    public int scorePercent(int correctCount, int total) {
        if (total <= 0) {
            return 0;
        }
        return (int) Math.round(correctCount * 100.0 / total);
    }
}
