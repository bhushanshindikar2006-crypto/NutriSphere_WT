package com.nutrisphere.intelligence.adherence;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping({"/api/barriers", "/api/adherence/barriers", "/api/adherence"})
@RequiredArgsConstructor
public class AdherenceController {
    private final AdherenceService adherenceService;
    private final SecurityUtils securityUtils;

    @PostMapping
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN')")
    public ApiResponse<AdherenceBarrier> recordBarrier(@RequestBody BarrierRequest req) {
        Long uid = securityUtils.hasRole("PATIENT")
            ? securityUtils.getCurrentUserId()
            : req.getPatientUserId();
        securityUtils.assertPatientAccess(uid);
        return ApiResponse.success(adherenceService.recordBarrier(
            uid, req.getBarrierType(),
            req.getBarrierDate() != null ? req.getBarrierDate() : LocalDate.now(),
            req.getMealType(), req.getDescription(), req.getDietPlanMealId()));
    }

    @GetMapping
    public ApiResponse<List<AdherenceBarrier>> getBarriers(@RequestParam(required = false) Long patientUserId) {
        Long uid = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(uid);
        return ApiResponse.success(adherenceService.getBarriers(uid));
    }

    @GetMapping("/my")
    public ApiResponse<List<AdherenceBarrier>> getMyBarriers() {
        return ApiResponse.success(adherenceService.getBarriers(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/deviations")
    public ApiResponse<List<com.nutrisphere.nutrition.logging.MealDeviation>> getDeviations(
            @RequestParam(required = false) Long patientUserId) {
        Long uid = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(uid);
        return ApiResponse.success(adherenceService.getPatientDeviations(uid));
    }

    @GetMapping({"/analysis", "/summary"})
    public ApiResponse<BarrierAnalysisResult> analyze(@RequestParam(required = false) Long patientUserId) {
        Long uid = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(uid);
        return ApiResponse.success(adherenceService.analyze(uid));
    }

    @PutMapping("/{id}/resolve")
    public ApiResponse<AdherenceBarrier> resolveBarrier(
            @PathVariable Long id,
            @RequestParam(required = false) String notes) {
        AdherenceBarrier barrier = adherenceService.getBarrier(id);
        securityUtils.assertPatientAccess(barrier.getPatientUserId());
        AdherenceBarrier resolved = adherenceService.resolveBarrier(id, securityUtils.getCurrentUserId(), notes);
        return ApiResponse.success("Barrier resolved successfully", resolved);
    }

    @Data
    public static class BarrierRequest {
        private Long patientUserId;
        private String barrierType;
        private LocalDate barrierDate;
        private String mealType;
        private String description;
        private Long dietPlanMealId;
    }
}
