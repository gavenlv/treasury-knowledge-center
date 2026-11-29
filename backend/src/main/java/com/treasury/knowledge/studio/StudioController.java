package com.treasury.knowledge.studio;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/studio")
public class StudioController {

    private final StudioService studioService;

    public StudioController(StudioService studioService) {
        this.studioService = studioService;
    }

    @GetMapping("/content")
    public StudioDtos.ContentResponse content() {
        return studioService.content();
    }

    @PostMapping("/tracks")
    public StudioDtos.TrackNode createTrack(@RequestBody StudioDtos.TrackRequest request) {
        return studioService.createTrack(request);
    }

    @PatchMapping("/tracks/{id}")
    public StudioDtos.TrackNode updateTrack(@PathVariable UUID id,
                                            @RequestBody StudioDtos.TrackRequest request) {
        return studioService.updateTrack(id, request);
    }

    @PostMapping("/tracks/{trackId}/modules")
    public StudioDtos.ModuleNode createModule(@PathVariable UUID trackId,
                                              @RequestBody StudioDtos.ModuleRequest request) {
        return studioService.createModule(trackId, request);
    }

    @PatchMapping("/modules/{id}")
    public StudioDtos.ModuleNode updateModule(@PathVariable UUID id,
                                              @RequestBody StudioDtos.ModuleRequest request) {
        return studioService.updateModule(id, request);
    }

    @PostMapping("/modules/{moduleId}/lessons")
    public StudioDtos.LessonNode createLesson(@PathVariable UUID moduleId,
                                              @RequestBody StudioDtos.LessonRequest request) {
        return studioService.createLesson(moduleId, request);
    }

    @PatchMapping("/lessons/{id}")
    public StudioDtos.LessonNode updateLesson(@PathVariable UUID id,
                                              @RequestBody StudioDtos.LessonRequest request) {
        return studioService.updateLesson(id, request);
    }

    @PostMapping("/certifications")
    public StudioDtos.CertificationNode createCertification(
            @RequestBody StudioDtos.CertificationRequest request) {
        return studioService.createCertification(request);
    }

    @PatchMapping("/certifications/{id}")
    public StudioDtos.CertificationNode updateCertification(@PathVariable UUID id,
                                                            @RequestBody StudioDtos.CertificationRequest request) {
        return studioService.updateCertification(id, request);
    }

    @GetMapping("/lessons/{lessonId}/questions")
    public List<StudioDtos.QuestionNode> practiceQuestions(@PathVariable UUID lessonId) {
        return studioService.practiceQuestions(lessonId);
    }

    @PostMapping("/lessons/{lessonId}/questions")
    public StudioDtos.QuestionNode createPracticeQuestion(@PathVariable UUID lessonId,
                                                          @RequestBody StudioDtos.QuestionRequest request) {
        return studioService.createPracticeQuestion(lessonId, request);
    }

    @GetMapping("/certifications/{certificationId}/questions")
    public List<StudioDtos.QuestionNode> examQuestions(@PathVariable UUID certificationId) {
        return studioService.examQuestions(certificationId);
    }

    @PostMapping("/certifications/{certificationId}/questions")
    public StudioDtos.QuestionNode createExamQuestion(@PathVariable UUID certificationId,
                                                      @RequestBody StudioDtos.QuestionRequest request) {
        return studioService.createExamQuestion(certificationId, request);
    }

    @PatchMapping("/questions/{id}")
    public StudioDtos.QuestionNode updateQuestion(@PathVariable UUID id,
                                                  @RequestBody StudioDtos.QuestionRequest request) {
        return studioService.updateQuestion(id, request);
    }

    @PatchMapping("/{resource}/{id}/status")
    public StudioDtos.StatusResponse setStatus(@PathVariable String resource, @PathVariable UUID id,
                                               @RequestBody StudioDtos.StatusRequest request) {
        return studioService.setStatus(resource, id, request);
    }
}
