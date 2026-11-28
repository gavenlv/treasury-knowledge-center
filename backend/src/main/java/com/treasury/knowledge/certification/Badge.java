package com.treasury.knowledge.certification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "badges")
public class Badge {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "certification_id", nullable = false)
    private UUID certificationId;

    @Column(name = "certification_code", nullable = false)
    private String certificationCode;

    @Column(name = "certification_title", nullable = false)
    private String certificationTitle;

    @Column(name = "certification_version", nullable = false)
    private String certificationVersion;

    @Column(name = "module_title")
    private String moduleTitle;

    @Column(name = "track_code")
    private String trackCode;

    @Column(nullable = false)
    private int score;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected Badge() {
    }

    public Badge(UUID id, UUID userId, UUID certificationId, String certificationCode, String certificationTitle,
                 String certificationVersion, String moduleTitle, String trackCode, int score, Instant issuedAt,
                 Instant expiresAt) {
        this.id = id;
        this.userId = userId;
        this.certificationId = certificationId;
        this.certificationCode = certificationCode;
        this.certificationTitle = certificationTitle;
        this.certificationVersion = certificationVersion;
        this.moduleTitle = moduleTitle;
        this.trackCode = trackCode;
        this.score = score;
        this.issuedAt = issuedAt;
        this.expiresAt = expiresAt;
    }

    public void renew(int score, Instant issuedAt, Instant expiresAt) {
        this.score = score;
        this.issuedAt = issuedAt;
        this.expiresAt = expiresAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public UUID getCertificationId() {
        return certificationId;
    }

    public String getCertificationCode() {
        return certificationCode;
    }

    public String getCertificationTitle() {
        return certificationTitle;
    }

    public String getCertificationVersion() {
        return certificationVersion;
    }

    public String getModuleTitle() {
        return moduleTitle;
    }

    public String getTrackCode() {
        return trackCode;
    }

    public int getScore() {
        return score;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
