package com.treasury.knowledge.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ModuleRepository extends JpaRepository<LearningModule, UUID> {

    List<LearningModule> findAllByOrderBySortOrderAsc();

    List<LearningModule> findByTrackIdOrderBySortOrderAsc(UUID trackId);

    Optional<LearningModule> findByCode(String code);
}
