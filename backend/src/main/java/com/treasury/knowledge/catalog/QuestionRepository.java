package com.treasury.knowledge.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface QuestionRepository extends JpaRepository<Question, UUID> {

    List<Question> findByLessonIdOrderBySortOrderAsc(UUID lessonId);

    List<Question> findByCertificationIdOrderBySortOrderAsc(UUID certificationId);
}
