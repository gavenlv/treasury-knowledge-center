package com.treasury.knowledge.certification;

import com.treasury.knowledge.common.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class CertificationController {

    private final ExamService examService;
    private final CurrentUser currentUser;

    public CertificationController(ExamService examService, CurrentUser currentUser) {
        this.examService = examService;
        this.currentUser = currentUser;
    }

    @GetMapping("/certifications")
    public List<ExamDtos.CertificationCard> certifications() {
        return examService.listCertifications(currentUser.id());
    }

    @GetMapping("/certifications/{id}")
    public ExamDtos.CertificationDetail certification(@PathVariable UUID id) {
        return examService.getCertification(id, currentUser.id());
    }

    @PostMapping("/certifications/{id}/attempts")
    public ExamDtos.StartAttemptResponse startAttempt(@PathVariable UUID id) {
        return examService.startAttempt(id, currentUser.id());
    }

    @GetMapping("/attempts/{attemptId}")
    public ExamDtos.AttemptRunner runner(@PathVariable UUID attemptId) {
        return examService.getRunner(attemptId, currentUser.id());
    }

    @GetMapping("/attempts/{attemptId}/result")
    public ExamDtos.AttemptResult result(@PathVariable UUID attemptId) {
        return examService.result(attemptId, currentUser.id());
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public ExamDtos.AttemptResult submit(@PathVariable UUID attemptId,
                                         @Valid @RequestBody ExamDtos.SubmitAttemptRequest request) {
        return examService.submit(attemptId, currentUser.id(), request);
    }

    @GetMapping("/me/badges")
    public List<ExamDtos.BadgeDto> badges() {
        return examService.listBadges(currentUser.id());
    }
}
