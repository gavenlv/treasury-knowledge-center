package com.treasury.knowledge.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TrackRepository extends JpaRepository<Track, UUID> {

    List<Track> findAllByOrderBySortOrderAsc();

    Optional<Track> findByCode(String code);
}
