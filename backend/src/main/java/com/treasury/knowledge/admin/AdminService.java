package com.treasury.knowledge.admin;

import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.certification.AttemptStatus;
import com.treasury.knowledge.certification.Badge;
import com.treasury.knowledge.certification.BadgeRepository;
import com.treasury.knowledge.certification.BadgeStatus;
import com.treasury.knowledge.certification.BadgeStatusService;
import com.treasury.knowledge.certification.ExamAttempt;
import com.treasury.knowledge.certification.ExamAttemptRepository;
import com.treasury.knowledge.progress.ProgressStatus;
import com.treasury.knowledge.progress.LessonProgress;
import com.treasury.knowledge.progress.LessonProgressRepository;
import com.treasury.knowledge.user.Role;
import com.treasury.knowledge.user.User;
import com.treasury.knowledge.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AdminService {

    private final UserRepository users;
    private final BadgeRepository badges;
    private final ExamAttemptRepository attempts;
    private final CertificationRepository certifications;
    private final LessonProgressRepository progressRepository;
    private final BadgeStatusService badgeStatusService;

    public AdminService(UserRepository users, BadgeRepository badges, ExamAttemptRepository attempts,
                        CertificationRepository certifications, LessonProgressRepository progressRepository,
                        BadgeStatusService badgeStatusService) {
        this.users = users;
        this.badges = badges;
        this.attempts = attempts;
        this.certifications = certifications;
        this.progressRepository = progressRepository;
        this.badgeStatusService = badgeStatusService;
    }

    public AdminDtos.AdminStats stats(String departmentFilter) {
        Instant now = Instant.now();
        List<User> learners = users.findAll().stream()
                .filter(user -> user.getRole() == Role.LEARNER)
                .filter(user -> departmentFilter == null || departmentFilter.isBlank()
                        || user.getDepartment().equalsIgnoreCase(departmentFilter))
                .toList();
        Set<UUID> learnerIds = learners.stream().map(User::getId).collect(Collectors.toSet());
        Map<UUID, User> usersById = users.findAll().stream()
                .collect(Collectors.toMap(User::getId, user -> user));

        List<Badge> allBadges = badges.findAllByOrderByIssuedAtDesc().stream()
                .filter(badge -> learnerIds.contains(badge.getUserId()))
                .toList();
        List<ExamAttempt> submitted = attempts.findByStatusOrderByStartedAtDesc(AttemptStatus.SUBMITTED).stream()
                .filter(attempt -> learnerIds.contains(attempt.getUserId()))
                .toList();

        Map<UUID, BadgeStatus> badgeStatuses = new HashMap<>();
        for (Badge badge : allBadges) {
            badgeStatuses.put(badge.getId(), badgeStatusService.statusOf(badge, now));
        }
        Instant sixtyDays = now.plus(60, ChronoUnit.DAYS);

        List<Map.Entry<String, List<User>>> groups = learners.stream()
                .collect(Collectors.groupingBy(user -> user.getDepartment() + "\u0000"
                        + (user.getTeam() == null ? "" : user.getTeam()),
                        LinkedHashMap::new, Collectors.toList()))
                .entrySet().stream().toList();

        List<AdminDtos.GroupRow> groupRows = new ArrayList<>();
        for (Map.Entry<String, List<User>> entry : groups) {
            String[] parts = entry.getKey().split("\u0000", -1);
            Set<UUID> groupIds = entry.getValue().stream().map(User::getId).collect(Collectors.toSet());
            List<Badge> groupBadges = allBadges.stream().filter(badge -> groupIds.contains(badge.getUserId())).toList();
            List<ExamAttempt> groupAttempts = submitted.stream()
                    .filter(attempt -> groupIds.contains(attempt.getUserId())).toList();
            int activeBadges = (int) groupBadges.stream()
                    .filter(badge -> badgeStatuses.get(badge.getId()) == BadgeStatus.ACTIVE).count();
            int certified = (int) groupBadges.stream()
                    .filter(badge -> badgeStatuses.get(badge.getId()) == BadgeStatus.ACTIVE)
                    .map(Badge::getUserId).distinct().count();
            int passCount = (int) groupAttempts.stream().filter(attempt -> Boolean.TRUE.equals(attempt.getPassed()))
                    .count();
            int expiring = (int) groupBadges.stream()
                    .filter(badge -> badgeStatuses.get(badge.getId()) == BadgeStatus.ACTIVE)
                    .filter(badge -> badge.getExpiresAt().isBefore(sixtyDays)).count();
            groupRows.add(new AdminDtos.GroupRow(parts[0], parts.length > 1 ? parts[1] : "",
                    entry.getValue().size(), certified, activeBadges, groupAttempts.size(),
                    passRate(passCount, groupAttempts.size()), expiring));
        }
        groupRows.sort(Comparator.comparing(AdminDtos.GroupRow::department)
                .thenComparing(AdminDtos.GroupRow::team));

        Map<UUID, Integer> badgeCountByCert = allBadges.stream()
                .collect(Collectors.groupingBy(Badge::getCertificationId, Collectors.summingInt(badge -> 1)));
        Map<UUID, List<ExamAttempt>> attemptsByCert = submitted.stream()
                .collect(Collectors.groupingBy(ExamAttempt::getCertificationId));
        List<Certification> activeCertifications = certifications.findAllByOrderBySortOrderAsc();
        Map<UUID, String> certificationTitles = activeCertifications.stream()
                .collect(Collectors.toMap(Certification::getId, Certification::getTitle));
        Map<UUID, String> certificationTitlesZh = activeCertifications.stream()
                .filter(certification -> certification.getTitleZh() != null)
                .collect(Collectors.toMap(Certification::getId, Certification::getTitleZh));
        List<AdminDtos.CertificationRow> certRows = activeCertifications.stream()
                .map(certification -> {
                    List<ExamAttempt> certAttempts = attemptsByCert.getOrDefault(certification.getId(), List.of());
                    int passCount = (int) certAttempts.stream()
                            .filter(attempt -> Boolean.TRUE.equals(attempt.getPassed())).count();
                    return new AdminDtos.CertificationRow(certification.getId(), certification.getCode(),
                            certification.getTitle(), certification.getVersion(),
                            badgeCountByCert.getOrDefault(certification.getId(), 0), certAttempts.size(),
                            passRate(passCount, certAttempts.size()),
                            certification.getLifecycleStatus() == ContentStatus.ACTIVE,
                            certification.getTitleZh());
                })
                .toList();

        List<AdminDtos.ExpiringRow> expiring = allBadges.stream()
                .filter(badge -> badgeStatuses.get(badge.getId()) == BadgeStatus.ACTIVE)
                .filter(badge -> badge.getExpiresAt().isBefore(sixtyDays))
                .sorted(Comparator.comparing(Badge::getExpiresAt))
                .map(badge -> {
                    User user = usersById.get(badge.getUserId());
                    return new AdminDtos.ExpiringRow(user.getDisplayName(), user.getDepartment(), user.getTeam(),
                            badge.getCertificationTitle(), badge.getCertificationVersion(), badge.getExpiresAt(),
                            BadgeStatusService.daysLeft(badge.getExpiresAt(), now),
                            certificationTitlesZh.get(badge.getCertificationId()));
                })
                .toList();

        List<AdminDtos.AttemptRow> recent = submitted.stream()
                .limit(12)
                .map(attempt -> {
                    User user = usersById.get(attempt.getUserId());
                    String certificationTitle = certificationTitles.getOrDefault(attempt.getCertificationId(),
                            attempt.getCertificationCode());
                    return new AdminDtos.AttemptRow(attempt.getId(), user.getDisplayName(), user.getDepartment(),
                            user.getTeam(), certificationTitle, attempt.getCertificationVersion(),
                            attempt.getScore() == null ? 0 : attempt.getScore(),
                            Boolean.TRUE.equals(attempt.getPassed()), attempt.getSubmittedAt(),
                            certificationTitlesZh.get(attempt.getCertificationId()));
                })
                .toList();

        long lessonsCompleted = progressRepository.findAll().stream()
                .filter(progress -> learnerIds.contains(progress.getUserId()))
                .filter(progress -> progress.getStatus() == ProgressStatus.COMPLETED)
                .count();
        int activeBadgeCount = (int) allBadges.stream()
                .filter(badge -> badgeStatuses.get(badge.getId()) == BadgeStatus.ACTIVE).count();
        int certifiedLearners = (int) allBadges.stream()
                .filter(badge -> badgeStatuses.get(badge.getId()) == BadgeStatus.ACTIVE)
                .map(Badge::getUserId).distinct().count();
        int passCount = (int) submitted.stream().filter(attempt -> Boolean.TRUE.equals(attempt.getPassed())).count();
        AdminDtos.Kpis kpis = new AdminDtos.Kpis(learners.size(), activeBadgeCount,
                expiring.size(), submitted.size(), passRate(passCount, submitted.size()), certifiedLearners);

        List<String> departments = new ArrayList<>(new LinkedHashSet<>(
                users.findAll().stream().map(User::getDepartment).sorted().toList()));

        return new AdminDtos.AdminStats(kpis, groupRows, certRows, expiring, recent, departments,
                departmentFilter == null ? "" : departmentFilter);
    }

    private static int passRate(int passed, int total) {
        if (total <= 0) {
            return 0;
        }
        return (int) Math.round(passed * 100.0 / total);
    }
}
