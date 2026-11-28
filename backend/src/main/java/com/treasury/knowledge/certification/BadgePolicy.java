package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Certification;

import java.time.Instant;
import java.util.List;

/**
 * Decides the lifecycle state of a badge given the certification versions that exist today.
 */
public interface BadgePolicy {

    BadgeStatus statusOf(Badge badge, List<Certification> versionsOfSameCode, Instant now);
}
