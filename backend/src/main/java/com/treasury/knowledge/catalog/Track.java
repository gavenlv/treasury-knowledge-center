package com.treasury.knowledge.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "tracks")
public class Track {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String name;

    private String tagline;

    private String description;

    @Column(name = "name_zh")
    private String nameZh;

    @Column(name = "tagline_zh")
    private String taglineZh;

    @Column(name = "description_zh")
    private String descriptionZh;

    private String accent;

    private String icon;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContentStatus status;

    protected Track() {
    }

    public Track(UUID id, String code, String name, String tagline, String description, String accent,
                 String icon, int sortOrder, ContentStatus status) {
        this.id = id;
        this.code = code;
        this.name = name;
        this.tagline = tagline;
        this.description = description;
        this.accent = accent;
        this.icon = icon;
        this.sortOrder = sortOrder;
        this.status = status;
    }

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getTagline() {
        return tagline;
    }

    public String getDescription() {
        return description;
    }

    public String getAccent() {
        return accent;
    }

    public String getIcon() {
        return icon;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public ContentStatus getStatus() {
        return status;
    }

    public String getNameZh() {
        return nameZh;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setTagline(String tagline) {
        this.tagline = tagline;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setAccent(String accent) {
        this.accent = accent;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public void setStatus(ContentStatus status) {
        this.status = status;
    }

    public void setNameZh(String nameZh) {
        this.nameZh = nameZh;
    }

    public String getTaglineZh() {
        return taglineZh;
    }

    public void setTaglineZh(String taglineZh) {
        this.taglineZh = taglineZh;
    }

    public String getDescriptionZh() {
        return descriptionZh;
    }

    public void setDescriptionZh(String descriptionZh) {
        this.descriptionZh = descriptionZh;
    }
}
