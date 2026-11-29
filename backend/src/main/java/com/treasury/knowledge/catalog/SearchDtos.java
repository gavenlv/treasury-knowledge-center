package com.treasury.knowledge.catalog;

import java.util.List;
import java.util.UUID;

public final class SearchDtos {

    private SearchDtos() {
    }

    /**
     * A single search result. {@code type} is one of lesson, module or certification; navigation
     * targets are filled in according to the type.
     */
    public record SearchHit(
            String type,
            String title,
            String titleZh,
            String snippet,
            String snippetZh,
            UUID moduleId,
            String moduleCode,
            String moduleTitle,
            String moduleTitleZh,
            String trackName,
            String trackNameZh,
            UUID lessonId,
            UUID certificationId,
            String level) {
    }

    public record SearchResponse(String query, List<SearchHit> hits) {
    }
}
