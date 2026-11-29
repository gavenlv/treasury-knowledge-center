package com.treasury.knowledge.certification;

import com.treasury.knowledge.catalog.Certification;
import com.treasury.knowledge.catalog.CertificationRepository;
import com.treasury.knowledge.catalog.ContentStatus;
import com.treasury.knowledge.catalog.LearningModule;
import com.treasury.knowledge.catalog.ModuleRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BadgeStatusService {

    private final CertificationRepository certifications;
    private final ModuleRepository modules;
    private final BadgePolicy badgePolicy;

    public BadgeStatusService(CertificationRepository certifications, ModuleRepository modules,
                              BadgePolicy badgePolicy) {
        this.certifications = certifications;
        this.modules = modules;
        this.badgePolicy = badgePolicy;
    }

    public BadgeStatus statusOf(Badge badge, Instant now) {
        List<Certification> versions = certifications.findByCodeOrderByEffectiveFromDesc(badge.getCertificationCode());
        return badgePolicy.statusOf(badge, versions, now);
    }

    public ExamDtos.BadgeDto toDto(Badge badge, Instant now) {
        Certification certification = certifications.findById(badge.getCertificationId()).orElse(null);
        LearningModule module = certification == null ? null
                : modules.findById(certification.getModuleId()).orElse(null);
        return new ExamDtos.BadgeDto(
                badge.getId(),
                badge.getCertificationCode(),
                badge.getCertificationTitle(),
                badge.getCertificationVersion(),
                badge.getModuleTitle(),
                badge.getTrackCode(),
                badge.getScore(),
                badge.getIssuedAt(),
                badge.getExpiresAt(),
                statusOf(badge, now).name(),
                certificationTitleZh(certification),
                module == null ? null : module.getTitleZh()
        );
    }

    /**
     * Badges stay pinned to the version they were issued for. When that version has no Chinese title of its own,
     * fall back to the Chinese title of the same certification code so Chinese readers never see an English name.
     */
    private String certificationTitleZh(Certification certification) {
        if (certification == null) {
            return null;
        }
        if (certification.getTitleZh() != null && !certification.getTitleZh().isBlank()) {
            return certification.getTitleZh();
        }
        return certifications.findByCodeOrderByEffectiveFromDesc(certification.getCode()).stream()
                .map(Certification::getTitleZh)
                .filter(titleZh -> titleZh != null && !titleZh.isBlank())
                .findFirst()
                .orElse(null);
    }

    public Map<UUID, ExamDtos.BadgeDto> toDtoMap(List<Badge> badges, Instant now) {
        return badges.stream().collect(Collectors.toMap(Badge::getCertificationId,
                badge -> toDto(badge, now), (first, second) -> first));
    }

    public static long daysLeft(Instant expiresAt, Instant now) {
        long seconds = expiresAt.getEpochSecond() - now.getEpochSecond();
        return Math.max(0, (long) Math.ceil(seconds / 86400.0));
    }

    public static <T> Map<UUID, T> byId(List<T> values, Function<T, UUID> id) {
        return values.stream().collect(Collectors.toMap(id, Function.identity(), (a, b) -> a));
    }
}
