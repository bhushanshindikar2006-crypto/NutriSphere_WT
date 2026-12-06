package com.nutrisphere.intelligence.adaptive;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/adaptive")
@RequiredArgsConstructor
public class AdaptiveController {
    private final AdaptiveEngineService adaptiveEngineService;
    private final SecurityUtils securityUtils;

    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'ADMIN')")
    public ApiResponse<List<AdaptiveRecommendation>> generate(
            @RequestParam(required = false) Long patientUserId,
            @RequestParam(required = false) Long dietPlanId,
            @RequestBody(required = false) GenerateRequest req) {
        Long pId = patientUserId != null ? patientUserId : (req != null ? req.getPatientUserId() : null);
        Long dpId = dietPlanId != null ? dietPlanId : (req != null ? req.getDietPlanId() : null);
        securityUtils.assertPatientAccess(pId);
        if (dpId != null) {
            adaptiveEngineService.assertPlanBelongsToPatient(dpId, pId);
        }
        return ApiResponse.success(adaptiveEngineService.generateRecommendations(pId, dpId));
    }

    @Data
    public static class GenerateRequest {
        private Long patientUserId;
        private Long dietPlanId;
    }

    @PostMapping("/evaluate")
    @PreAuthorize("hasRole('DIETITIAN')")
    public ApiResponse<List<AdaptiveRecommendation>> evaluate(
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) Long patientUserId,
            @RequestParam(required = false) Long dietPlanId) {
        Long pId = patientId != null ? patientId : (patientUserId != null ? patientUserId : securityUtils.getCurrentUserId());
        securityUtils.assertPatientAccess(pId);
        if (dietPlanId != null) {
            adaptiveEngineService.assertPlanBelongsToPatient(dietPlanId, pId);
        }
        return ApiResponse.success(adaptiveEngineService.generateRecommendations(pId, dietPlanId));
    }

    @GetMapping("/patient/{patientUserId}")
    public ApiResponse<List<AdaptiveRecommendation>> getForPatient(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(adaptiveEngineService.getForPatient(patientUserId));
    }

    @GetMapping("/recommendations")
    public ApiResponse<List<AdaptiveRecommendation>> getRecommendations(
            @RequestParam(required = false) Long patientUserId) {
        Long uid = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(uid);
        return ApiResponse.success(adaptiveEngineService.getForPatient(uid));
    }

    @GetMapping("/recommendations/pending")
    @PreAuthorize("hasAnyRole('DIETITIAN', 'DOCTOR', 'ADMIN', 'PATIENT')")
    public ApiResponse<List<AdaptiveRecommendation>> getPendingRecommendations(
            @RequestParam(required = false) Long patientUserId) {
        if (patientUserId != null) {
            securityUtils.assertPatientAccess(patientUserId);
            return ApiResponse.success(adaptiveEngineService.getForPatient(patientUserId).stream()
                .filter(r -> r.getStatus() == AdaptiveRecommendationStatus.PENDING_REVIEW).toList());
        }
        if (securityUtils.hasRole("ADMIN")) {
            return ApiResponse.success(adaptiveEngineService.getAllPending());
        }
        if (securityUtils.hasRole("DIETITIAN")) {
            return ApiResponse.success(adaptiveEngineService.getPendingForDietitianCohort(securityUtils.getCurrentUserId()));
        }
        Long uid = securityUtils.getCurrentUserId();
        return ApiResponse.success(adaptiveEngineService.getForPatient(uid).stream()
            .filter(r -> r.getStatus() == AdaptiveRecommendationStatus.PENDING_REVIEW).toList());
    }

    @GetMapping("/plan/{dietPlanId}/pending")
    @PreAuthorize("hasRole('DIETITIAN')")
    public ApiResponse<List<AdaptiveRecommendation>> getPending(@PathVariable Long dietPlanId) {
        Long patientUserId = adaptiveEngineService.getPatientUserIdForPlan(dietPlanId);
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(adaptiveEngineService.getPendingReviews(dietPlanId));
    }

    @PostMapping({"/{id}/review", "/recommendations/{id}/review"})
    @PreAuthorize("hasRole('DIETITIAN')")
    public ApiResponse<AdaptiveRecommendation> review(@PathVariable Long id,
            @RequestBody ReviewRequest req) {
        securityUtils.assertPatientAccess(adaptiveEngineService.getPatientUserIdForRecommendation(id));
        return ApiResponse.success(adaptiveEngineService.reviewRecommendation(
            id, securityUtils.getCurrentUserId(), req.isApproved(), req.getNotes()));
    }

    @PutMapping({"/recommendations/{id}/approve", "/{id}/approve"})
    @PreAuthorize("hasRole('DIETITIAN')")
    public ApiResponse<AdaptiveRecommendation> approve(@PathVariable Long id) {
        securityUtils.assertPatientAccess(adaptiveEngineService.getPatientUserIdForRecommendation(id));
        return ApiResponse.success(adaptiveEngineService.reviewRecommendation(
            id, securityUtils.getCurrentUserId(), true, "Approved by Dietitian"));
    }

    @PutMapping({"/recommendations/{id}/reject", "/{id}/reject"})
    @PreAuthorize("hasRole('DIETITIAN')")
    public ApiResponse<AdaptiveRecommendation> reject(@PathVariable Long id,
            @RequestBody(required = false) ReviewRequest req) {
        securityUtils.assertPatientAccess(adaptiveEngineService.getPatientUserIdForRecommendation(id));
        String notes = req != null && req.getNotes() != null && !req.getNotes().isBlank()
            ? req.getNotes() : "Rejected by Dietitian";
        return ApiResponse.success(adaptiveEngineService.reviewRecommendation(
            id, securityUtils.getCurrentUserId(), false, notes));
    }

    @PostMapping({"/recommendations/{id}/implement", "/{id}/implement"})
    @PreAuthorize("hasAnyRole('DIETITIAN', 'ADMIN')")
    public ApiResponse<AdaptiveRecommendation> implement(@PathVariable Long id,
            @RequestBody(required = false) ReviewRequest req) {
        securityUtils.assertPatientAccess(adaptiveEngineService.getPatientUserIdForRecommendation(id));
        return ApiResponse.success(adaptiveEngineService.implementRecommendation(
            id, securityUtils.getCurrentUserId(), req != null ? req.getNotes() : null));
    }

    @Data
    public static class ReviewRequest {
        private boolean approved;
        private String notes;
    }
}
