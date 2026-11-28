package com.treasury.knowledge.certification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BadgeRepository extends JpaRepository<Badge, UUID> {

    List<Badge> findByUserIdOrderByIssuedAtDesc(UUID userId);

    Optional<Badge> findByUserIdAndCertificationId(UUID userId, UUID certificationId);

    List<Badge> findAllByOrderByIssuedAtDesc();
}
