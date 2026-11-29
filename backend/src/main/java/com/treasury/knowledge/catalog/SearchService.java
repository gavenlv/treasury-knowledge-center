package com.treasury.knowledge.catalog;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Lightweight in-memory search over the whole catalogue. The curriculum is small (tens of lessons),
 * so scanning titles, subtitles and lesson bodies is both simpler and faster than maintaining a
 * separate full-text index.
 */
@Service
public class SearchService {

    private static final int LIMIT = 24;

    private final LessonRepository lessons;
    private final ModuleRepository modules;
    private final TrackRepository tracks;
    private final CertificationRepository certifications;

    public SearchService(LessonRepository lessons, ModuleRepository modules, TrackRepository tracks,
                         CertificationRepository certifications) {
        this.lessons = lessons;
        this.modules = modules;
        this.tracks = tracks;
        this.certifications = certifications;
    }

    @Transactional(readOnly = true)
    public SearchDtos.SearchResponse search(String rawQuery) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        if (query.length() < 2) {
            return new SearchDtos.SearchResponse(query, List.of());
        }
        String needle = query.toLowerCase(Locale.ROOT);

        List<Track> trackList = tracks.findAll().stream()
                .filter(track -> track.getStatus() == ContentStatus.ACTIVE)
                .toList();
        var trackById = trackList.stream().collect(Collectors.toMap(Track::getId, Function.identity()));
        List<LearningModule> allModules = modules.findAll().stream()
                .filter(module -> module.getStatus() == ContentStatus.ACTIVE
                        && trackById.containsKey(module.getTrackId()))
                .toList();
        var moduleById = allModules.stream().collect(Collectors.toMap(LearningModule::getId, Function.identity()));

        List<Scored> scored = new ArrayList<>();

        for (Lesson lesson : lessons.findAllByOrderByModuleIdAscSortOrderAsc()) {
            LearningModule module = moduleById.get(lesson.getModuleId());
            if (lesson.getStatus() != ContentStatus.ACTIVE || module == null) {
                continue;
            }
            Track track = trackById.get(module.getTrackId());
            int rank = rank(needle,
                    lesson.getTitle(), lesson.getTitleZh(),
                    lesson.getSubtitle(), lesson.getSubtitleZh());
            String snippet = null;
            String snippetZh = null;
            if (rank < 0) {
                snippet = snippet(lesson.getContentMd(), needle);
                snippetZh = snippet(lesson.getContentMdZh(), needle);
                if (snippet != null || snippetZh != null) {
                    rank = 2;
                }
            }
            if (rank < 0) {
                continue;
            }
            scored.add(new Scored(rank, new SearchDtos.SearchHit(
                    "lesson", lesson.getTitle(), lesson.getTitleZh(), snippet, snippetZh,
                    lesson.getModuleId(), module == null ? null : module.getCode(),
                    module == null ? null : module.getTitle(), module == null ? null : module.getTitleZh(),
                    track == null ? null : track.getName(), track == null ? null : track.getNameZh(),
                    lesson.getId(), null, lesson.getLevel())));
        }

        for (LearningModule module : allModules) {
            Track track = trackById.get(module.getTrackId());
            int rank = rank(needle, module.getTitle(), module.getTitleZh());
            String snippet = null;
            String snippetZh = null;
            if (rank < 0) {
                snippet = snippet(module.getSummary(), needle);
                snippetZh = snippet(module.getSummaryZh(), needle);
                rank = snippet != null || snippetZh != null ? 1 : -1;
            }
            if (rank < 0) {
                snippet = snippet(module.getDescription(), needle);
                snippetZh = snippet(module.getDescriptionZh(), needle);
                rank = snippet != null || snippetZh != null ? 2 : -1;
            }
            if (rank < 0) {
                continue;
            }
            scored.add(new Scored(rank, new SearchDtos.SearchHit(
                    "module", module.getTitle(), module.getTitleZh(), snippet, snippetZh,
                    module.getId(), module.getCode(), module.getTitle(), module.getTitleZh(),
                    track == null ? null : track.getName(), track == null ? null : track.getNameZh(),
                    null, null, module.getLevel())));
        }

        for (Certification certification : certifications.findAll()) {
            if (certification.getLifecycleStatus() != ContentStatus.ACTIVE) {
                continue;
            }
            LearningModule module = moduleById.get(certification.getModuleId());
            if (module == null) {
                continue;
            }
            Track track = trackById.get(module.getTrackId());
            int rank = rank(needle, certification.getTitle(), certification.getTitleZh());
            String snippet = null;
            String snippetZh = null;
            if (rank < 0) {
                snippet = snippet(certification.getDescription(), needle);
                snippetZh = snippet(certification.getDescriptionZh(), needle);
                rank = snippet != null || snippetZh != null ? 2 : -1;
            }
            if (rank < 0) {
                continue;
            }
            scored.add(new Scored(rank, new SearchDtos.SearchHit(
                    "certification", certification.getTitle(), certification.getTitleZh(), snippet, snippetZh,
                    certification.getModuleId(), module == null ? null : module.getCode(),
                    module == null ? null : module.getTitle(), module == null ? null : module.getTitleZh(),
                    track == null ? null : track.getName(), track == null ? null : track.getNameZh(),
                    null, certification.getId(), certification.getLevel())));
        }

        List<SearchDtos.SearchHit> hits = scored.stream()
                .sorted(Comparator.comparingInt(Scored::rank).thenComparing(scoredHit -> scoredHit.hit().title()))
                .limit(LIMIT)
                .map(Scored::hit)
                .toList();
        return new SearchDtos.SearchResponse(query, hits);
    }

    /** Returns 0 for a title hit, 1 for a subtitle hit, or -1 when neither field contains the query. */
    private static int rank(String needle, String... fields) {
        for (int index = 0; index < fields.length; index++) {
            if (contains(fields[index], needle)) {
                return index < 2 ? 0 : 1;
            }
        }
        return -1;
    }

    private static boolean contains(String text, String needle) {
        return text != null && text.toLowerCase(Locale.ROOT).contains(needle);
    }

    private static String snippet(String text, String needle) {
        if (text == null) {
            return null;
        }
        int index = text.toLowerCase(Locale.ROOT).indexOf(needle);
        if (index < 0) {
            return null;
        }
        int start = Math.max(0, index - 70);
        int end = Math.min(text.length(), index + needle.length() + 110);
        String raw = text.substring(start, end)
                .replaceAll("```[a-zA-Z]*", " ")
                .replaceAll("[#*`>|]+", " ")
                .replaceAll("\\s+", " ")
                .trim();
        return (start > 0 ? "…" : "") + raw + (end < text.length() ? "…" : "");
    }

    private record Scored(int rank, SearchDtos.SearchHit hit) {
    }
}
