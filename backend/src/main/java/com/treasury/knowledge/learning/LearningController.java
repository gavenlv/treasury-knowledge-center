package com.treasury.knowledge.learning;

import com.treasury.knowledge.common.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api")
public class LearningController {

    private final LearningService learningService;
    private final CurrentUser currentUser;

    public LearningController(LearningService learningService, CurrentUser currentUser) {
        this.learningService = learningService;
        this.currentUser = currentUser;
    }

    @GetMapping("/lessons/{id}")
    public LearningDtos.LessonDetail lesson(@PathVariable UUID id) {
        return learningService.getLesson(id, currentUser.id());
    }

    @PostMapping("/lessons/{id}/practice/check")
    public LearningDtos.PracticeCheckResponse check(@PathVariable UUID id,
                                                    @Valid @RequestBody LearningDtos.PracticeCheckRequest request) {
        return learningService.checkPractice(id, currentUser.id(), request);
    }

    @PostMapping("/lessons/{id}/complete")
    public LearningDtos.ProgressCheckResponse complete(@PathVariable UUID id) {
        return learningService.completeLesson(id, currentUser.id());
    }

    @GetMapping("/me/overview")
    public LearningDtos.Overview overview() {
        return learningService.overview(currentUser.id());
    }
}
