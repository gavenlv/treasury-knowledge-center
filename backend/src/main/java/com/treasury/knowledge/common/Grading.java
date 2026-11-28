package com.treasury.knowledge.common;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Legacy static helper retained for seed code and simple call sites.
 * New code should depend on {@link GradingPolicy}.
 */
@Deprecated
public final class Grading {

    private Grading() {
    }

    public static boolean isCorrect(List<String> selected, List<String> correctOptions) {
        if (selected == null || selected.isEmpty()) {
            return false;
        }
        Set<String> selectedSet = selected.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        Set<String> correctSet = correctOptions.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        return !correctSet.isEmpty() && selectedSet.equals(correctSet);
    }

    public static int percent(int correctCount, int total) {
        if (total <= 0) {
            return 0;
        }
        return (int) Math.round(correctCount * 100.0 / total);
    }
}
