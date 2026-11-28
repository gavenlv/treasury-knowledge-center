package com.treasury.knowledge.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CertificationRepository extends JpaRepository<Certification, UUID> {

    List<Certification> findAllByOrderBySortOrderAsc();

    List<Certification> findAllByLifecycleStatusOrderBySortOrderAsc(ContentStatus status);

    List<Certification> findByModuleId(UUID moduleId);

    Optional<Certification> findByCodeAndVersion(String code, String version);

    List<Certification> findByCodeOrderByEffectiveFromDesc(String code);
}
