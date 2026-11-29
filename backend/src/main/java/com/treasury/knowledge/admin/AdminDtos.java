package com.treasury.knowledge.admin;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record AdminStats(
            Kpis kpis,
            List<GroupRow> groups,
            List<CertificationRow> certifications,
            List<ExpiringRow> expiringSoon,
            List<AttemptRow> recentAttempts,
            List<String> departments,
            String departmentFilter
    ) {
    }

    public record Kpis(int learners, int activeBadges, int expiringSoon, int totalAttempts, int passRate,
                       int certifiedLearners) {
    }

    public record GroupRow(String department, String team, int learners, int certified, int badges, int attempts,
                           int passRate, int expiring) {
    }

    public record CertificationRow(UUID id, String code, String title, String version, int issued, int attempts,
                                   int passRate, boolean active, String titleZh) {
    }

    public record ExpiringRow(String userName, String department, String team, String certificationTitle,
                              String version, Instant expiresAt, long daysLeft, String certificationTitleZh) {
    }

    public record AttemptRow(UUID id, String userName, String department, String team, String certificationTitle,
                             String version, int score, boolean passed, Instant submittedAt,
                             String certificationTitleZh) {
    }
}
