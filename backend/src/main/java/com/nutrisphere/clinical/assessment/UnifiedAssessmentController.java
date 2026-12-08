package com.nutrisphere.clinical.assessment;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/nutrition/assessment", "/api/assessment"})
@RequiredArgsConstructor
public class UnifiedAssessmentController {

    private final UnifiedHealthAssessmentService assessmentService;
    private final SecurityUtils securityUtils;

    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<UnifiedHealthAssessmentResponse> getMyAssessment() {
        Long uid = securityUtils.getCurrentUserId();
        return ApiResponse.success(assessmentService.getOrGenerateAssessment(uid, uid));
    }

    @PostMapping("/my/generate")
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<UnifiedHealthAssessmentResponse> generateMyAssessment() {
        Long uid = securityUtils.getCurrentUserId();
        return ApiResponse.success("Unified patient health assessment updated",
            assessmentService.generateAndSaveAssessment(uid, uid));
    }

    @GetMapping("/patient/{patientUserId}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<UnifiedHealthAssessmentResponse> getPatientAssessment(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(assessmentService.getOrGenerateAssessment(patientUserId, securityUtils.getCurrentUserId()));
    }

    @PostMapping("/patient/{patientUserId}/generate")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<UnifiedHealthAssessmentResponse> generatePatientAssessment(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success("Unified patient health assessment generated",
            assessmentService.generateAndSaveAssessment(patientUserId, securityUtils.getCurrentUserId()));
    }

    @GetMapping("/patient/{patientUserId}/history")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<List<PatientHealthAssessment>> getHistory(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(assessmentService.getHistory(patientUserId));
    }
}
