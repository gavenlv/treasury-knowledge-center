package com.treasury.knowledge.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LessonRepository extends JpaRepository<Lesson, UUID> {

    List<Lesson> findByModuleIdOrderBySortOrderAsc(UUID moduleId);

    List<Lesson> findAllByOrderByModuleIdAscSortOrderAsc();
}
