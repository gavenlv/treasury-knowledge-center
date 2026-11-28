package com.treasury.knowledge.certification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ExamAnswerRepository extends JpaRepository<ExamAnswer, UUID> {

    List<ExamAnswer> findByAttemptId(UUID attemptId);

    void deleteByAttemptId(UUID attemptId);
}
