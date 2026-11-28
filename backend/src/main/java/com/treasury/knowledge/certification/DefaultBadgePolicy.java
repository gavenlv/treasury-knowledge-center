package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.ContentStatus;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Component
public class DefaultBadgePolicy implements BadgePolicy {

    @Override
    public BadgeStatus statusOf(Badge badge, List<Certification> versionsOfSameCode, Instant now) {
        if (!badge.getExpiresAt().isAfter(now)) {
            return BadgeStatus.EXPIRED;
        }
        Optional<Certification> active = versionsOfSameCode.stream()
                .filter(certification -> certification.getLifecycleStatus() == ContentStatus.ACTIVE)
                .findFirst();
        if (active.isPresent() && !active.get().getId().equals(badge.getCertificationId())) {
            return BadgeStatus.SUPERSEDED;
        }
        return BadgeStatus.ACTIVE;
    }
}
