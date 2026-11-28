package com.treasury.knowledge.certification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, UUID> {

    Optional<ExamAttempt> findByIdAndUserId(UUID id, UUID userId);

    Optional<ExamAttempt> findFirstByUserIdAndCertificationIdAndStatus(UUID userId, UUID certificationId,
                                                                      AttemptStatus status);

    List<ExamAttempt> findByUserIdOrderByStartedAtDesc(UUID userId);

    List<ExamAttempt> findByStatusOrderByStartedAtDesc(AttemptStatus status);

    List<ExamAttempt> findAllByOrderByStartedAtDesc();
}
