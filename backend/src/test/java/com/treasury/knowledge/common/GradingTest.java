package com.treasury.knowledge.common;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class GradingTest {

    @Test
    void requiresExactOptionSet() {
        assertThat(Grading.isCorrect(List.of("A", "C"), List.of("C", "A"))).isTrue();
        assertThat(Grading.isCorrect(List.of("A"), List.of("A", "C"))).isFalse();
        assertThat(Grading.isCorrect(List.of("A", "B", "C"), List.of("A", "C"))).isFalse();
    }

    @Test
    void emptySelectionIsIncorrect() {
        assertThat(Grading.isCorrect(List.of(), List.of("A"))).isFalse();
        assertThat(Grading.isCorrect(null, List.of("A"))).isFalse();
    }

    @Test
    void percentRoundsToNearestWholeNumber() {
        assertThat(Grading.percent(2, 7)).isEqualTo(29);
        assertThat(Grading.percent(6, 7)).isEqualTo(86);
        assertThat(Grading.percent(0, 0)).isZero();
    }
}
