package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.ContentStatus;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class DefaultBadgePolicyTest {

    private final DefaultBadgePolicy policy = new DefaultBadgePolicy();

    @Test
    void activeWhenTheBadgeIsUnexpiredAndItsVersionIsCurrent() {
        UUID certificationId = UUID.randomUUID();
        Badge badge = badge(certificationId, Instant.now().plus(30, ChronoUnit.DAYS));

        BadgeStatus status = policy.statusOf(badge,
                List.of(certification(certificationId, ContentStatus.ACTIVE)), Instant.now());

        assertThat(status).isEqualTo(BadgeStatus.ACTIVE);
    }

    @Test
    void supersededWhenAnotherVersionOfTheSameCertificationIsActive() {
        UUID certificationId = UUID.randomUUID();
        Badge badge = badge(certificationId, Instant.now().plus(30, ChronoUnit.DAYS));

        BadgeStatus status = policy.statusOf(badge,
                List.of(certification(certificationId, ContentStatus.RETIRED),
                        certification(UUID.randomUUID(), ContentStatus.ACTIVE)), Instant.now());

        assertThat(status).isEqualTo(BadgeStatus.SUPERSEDED);
    }

    @Test
    void expiredWhenTheValidityDateHasPassed() {
        UUID certificationId = UUID.randomUUID();
        Badge badge = badge(certificationId, Instant.now().minus(1, ChronoUnit.DAYS));

        BadgeStatus status = policy.statusOf(badge,
                List.of(certification(certificationId, ContentStatus.ACTIVE)), Instant.now());

        assertThat(status).isEqualTo(BadgeStatus.EXPIRED);
    }

    private static Badge badge(UUID certificationId, Instant expiresAt) {
        return new Badge(UUID.randomUUID(), UUID.randomUUID(), certificationId, "IRRBB", "IRRBB", "2.0",
                "IRRBB", "business", 90, Instant.now().minus(10, ChronoUnit.DAYS), expiresAt);
    }

    private static Certification certification(UUID id, ContentStatus status) {
        return new Certification(id, "IRRBB", "2.0", "IRRBB", "Description", UUID.randomUUID(),
                80, 10, 25, 12, status, LocalDate.now().minusMonths(1), null, 1);
    }
}
