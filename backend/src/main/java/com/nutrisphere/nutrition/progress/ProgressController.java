package com.nutrisphere.nutrition.progress;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.nutrition.progress.dto.*;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/nutrition/progress")
@RequiredArgsConstructor
public class ProgressController {
    private final ProgressService progressService;
    private final SecurityUtils securityUtils;

    @GetMapping("/analytics")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<ProgressAnalyticsResponse> getAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long patientUserId) {
        Long targetPatientId = patientUserId != null ? patientUserId : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        return ApiResponse.success(progressService.getAnalytics(targetPatientId, startDate, endDate));
    }

    @PostMapping("/measurements")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<MeasurementResponse> recordMeasurement(@RequestBody MeasurementRequest req) {
        Long targetPatientId = req.getPatientUserId() != null ? req.getPatientUserId() : securityUtils.getCurrentUserId();
        securityUtils.assertPatientAccess(targetPatientId);
        req.setPatientUserId(targetPatientId);
        return ApiResponse.success(progressService.recordMeasurement(securityUtils.getCurrentUserId(), req));
    }

    @PutMapping("/measurements/{id}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<MeasurementResponse> updateMeasurement(
            @PathVariable Long id,
            @RequestBody MeasurementRequest req) {
        securityUtils.assertPatientAccess(progressService.getMeasurementPatientUserId(id));
        return ApiResponse.success(progressService.updateMeasurement(id, securityUtils.getCurrentUserId(), req));
    }

    @DeleteMapping("/measurements/{id}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<Void> deleteMeasurement(@PathVariable Long id) {
        securityUtils.assertPatientAccess(progressService.getMeasurementPatientUserId(id));
        progressService.deleteMeasurement(id, securityUtils.getCurrentUserId());
        return ApiResponse.success("Measurement entry deleted", null);
    }

    @GetMapping("/measurements")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<MeasurementResponse>> getMyMeasurements() {
        return ApiResponse.success(progressService.getMeasurements(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/measurements/{patientUserId}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<MeasurementResponse>> getMeasurements(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(progressService.getMeasurements(patientUserId));
    }

    @GetMapping("/{patientUserId}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DIETITIAN', 'DOCTOR', 'ADMIN')")
    public ApiResponse<List<ProgressResponse>> getProgress(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(progressService.getProgress(patientUserId));
    }
}
