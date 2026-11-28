package com.treasury.knowledge.catalog;

import com.treasury.knowledge.common.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;
    private final CurrentUser currentUser;

    public CatalogController(CatalogService catalogService, CurrentUser currentUser) {
        this.catalogService = catalogService;
        this.currentUser = currentUser;
    }

    @GetMapping("/tracks")
    public List<CatalogDtos.TrackCard> tracks() {
        return catalogService.listTracks(currentUser.id());
    }

    @GetMapping("/tracks/{code}")
    public CatalogDtos.TrackDetail track(@PathVariable String code) {
        return catalogService.getTrack(code, currentUser.id());
    }

    @GetMapping("/modules/{id}")
    public CatalogDtos.ModuleDetail module(@PathVariable UUID id) {
        return catalogService.getModule(id, currentUser.id());
    }
}
