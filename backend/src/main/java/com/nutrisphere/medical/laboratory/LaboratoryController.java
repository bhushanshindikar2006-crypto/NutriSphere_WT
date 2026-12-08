package com.nutrisphere.medical.laboratory;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.file.FileStorageService;
import com.nutrisphere.file.FileValidationService;
import com.nutrisphere.file.dto.FileUploadResponse;
import com.nutrisphere.medical.laboratory.dto.ConfirmLabValuesRequest;
import com.nutrisphere.medical.laboratory.dto.LabExtractionPreviewResponse;
import com.nutrisphere.medical.laboratory.extraction.LabReportParserService;
import com.nutrisphere.medical.laboratory.extraction.LabVocabularyMapper;
import com.nutrisphere.privacy.PrivacyConsentService;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/medical/laboratory")
@RequiredArgsConstructor
public class LaboratoryController {
    private final LaboratoryService labService;
    private final SecurityUtils securityUtils;
    private final LabReportParserService parserService;
    private final FileValidationService fileValidationService;
    private final LabVocabularyMapper vocabularyMapper;

    @Autowired(required = false)
    private PrivacyConsentService privacyConsentService;

    @Autowired(required = false)
    private FileStorageService fileStorageService;

    private void assertConsentIfNeeded(Long patientUserId) {
        if (privacyConsentService != null) {
            privacyConsentService.assertLabShareConsent(patientUserId, securityUtils.getCurrentUser().getRole());
        }
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<List<LaboratoryReport>> getMyReports() {
        return ApiResponse.success(labService.getForPatient(securityUtils.getCurrentUserId()));
    }

    @GetMapping("/patient/{patientUserId}")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT','ADMIN')")
    public ApiResponse<List<LaboratoryReport>> getForPatient(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        assertConsentIfNeeded(patientUserId);
        return ApiResponse.success(labService.getForPatient(patientUserId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT')")
    public ApiResponse<LaboratoryReport> getById(@PathVariable Long id) {
        LaboratoryReport report = labService.getById(id);
        securityUtils.assertPatientAccess(report.getPatientUserId());
        assertConsentIfNeeded(report.getPatientUserId());
        return ApiResponse.success(report);
    }

    @GetMapping("/{id}/values")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT')")
    public ApiResponse<List<LaboratoryValue>> getValues(@PathVariable Long id) {
        LaboratoryReport report = labService.getById(id);
        securityUtils.assertPatientAccess(report.getPatientUserId());
        assertConsentIfNeeded(report.getPatientUserId());
        return ApiResponse.success(labService.getValues(id));
    }

    @PostMapping("/{id}/analyze")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT','ADMIN')")
    public ApiResponse<com.nutrisphere.medical.laboratory.dto.BloodReportAnalysisResponse> analyzeReport(@PathVariable Long id) {
        LaboratoryReport report = labService.getById(id);
        securityUtils.assertPatientAccess(report.getPatientUserId());
        assertConsentIfNeeded(report.getPatientUserId());
        return ApiResponse.success(labService.analyzeReport(id));
    }

    @GetMapping("/patient/{patientUserId}/longitudinal")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT','ADMIN')")
    public ApiResponse<com.nutrisphere.medical.laboratory.dto.LongitudinalComparisonResponse> getLongitudinal(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        assertConsentIfNeeded(patientUserId);
        return ApiResponse.success(labService.getLongitudinalComparison(patientUserId));
    }

    @GetMapping("/my/longitudinal")
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<com.nutrisphere.medical.laboratory.dto.LongitudinalComparisonResponse> getMyLongitudinal() {
        return ApiResponse.success(labService.getLongitudinalComparison(securityUtils.getCurrentUserId()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN','PATIENT')")
    public ApiResponse<LaboratoryReport> create(@RequestBody LaboratoryReport report) {
        report.setId(null);
        if (securityUtils.hasRole("PATIENT")) {
            report.setPatientUserId(securityUtils.getCurrentUserId());
        } else {
            securityUtils.assertPatientAccess(report.getPatientUserId());
            assertConsentIfNeeded(report.getPatientUserId());
            report.setDoctorUserId(securityUtils.getCurrentUserId());
        }
        return ApiResponse.success(labService.create(report));
    }

    @PostMapping("/{id}/values")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN','PATIENT')")
    public ApiResponse<LaboratoryValue> addValue(@PathVariable Long id, @RequestBody LaboratoryValue value) {
        LaboratoryReport report = labService.getById(id);
        securityUtils.assertPatientAccess(report.getPatientUserId());
        assertConsentIfNeeded(report.getPatientUserId());
        value.setId(null);
        value.setReportId(id);
        return ApiResponse.success(labService.addValue(value));
    }

    @GetMapping("/vocabulary")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','DIETITIAN','ADMIN')")
    public ApiResponse<List<String>> getVocabulary() {
        return ApiResponse.success(vocabularyMapper.getFixedVocabularyNames());
    }

    @PostMapping("/extract")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','ADMIN')")
    public ApiResponse<LabExtractionPreviewResponse> extractLabReport(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "reportId", required = false) Long reportId) throws IOException {
        fileValidationService.validate(file);
        LaboratoryReport targetReport = null;
        if (reportId != null) {
            targetReport = labService.getById(reportId);
            securityUtils.assertPatientAccess(targetReport.getPatientUserId());
            assertConsentIfNeeded(targetReport.getPatientUserId());
        }
        LabExtractionPreviewResponse preview = parserService.extractAndParse(file, reportId);
        if (fileStorageService != null) {
            FileUploadResponse uploaded = fileStorageService.store(
                file,
                securityUtils.getCurrentUserId(),
                "lab",
                reportId != null ? "LABORATORY_REPORT" : "GENERAL",
                reportId
            );
            preview.setFilePath(uploaded.getDownloadUrl());
            preview.setFileSize(uploaded.getFileSize());
            if (targetReport != null) {
                targetReport.setFilePath(uploaded.getDownloadUrl());
                targetReport.setFileName(uploaded.getOriginalFilename());
                targetReport.setFileSize(uploaded.getFileSize());
                targetReport.setExtractionMethod(preview.getExtractionMethod());
                targetReport.setExtractionStatus(preview.getStatus());
                targetReport.setExtractedRawText(preview.getRawTextPreview());
                labService.update(reportId, targetReport);
            }
        }
        return ApiResponse.success(preview);
    }

    @PostMapping("/{id}/confirm-values")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','ADMIN')")
    public ApiResponse<List<LaboratoryValue>> confirmExtractedValues(
            @PathVariable Long id,
            @RequestBody ConfirmLabValuesRequest request) {
        LaboratoryReport report = labService.getById(id);
        securityUtils.assertPatientAccess(report.getPatientUserId());
        assertConsentIfNeeded(report.getPatientUserId());
        return ApiResponse.success("Confirmed laboratory values saved",
            labService.confirmExtractedValues(id, request, securityUtils.getCurrentUserId()));
    }

    @PutMapping("/values/{valueId}")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','DIETITIAN','ADMIN')")
    public ApiResponse<LaboratoryValue> correctValue(
            @PathVariable Long valueId,
            @RequestBody ConfirmLabValuesRequest.ConfirmedValueItem correction) {
        LaboratoryValue val = labService.getValueById(valueId);
        LaboratoryReport report = labService.getById(val.getReportId());
        securityUtils.assertPatientAccess(report.getPatientUserId());
        assertConsentIfNeeded(report.getPatientUserId());
        return ApiResponse.success("Laboratory value updated cleanly",
            labService.correctValue(valueId, securityUtils.getCurrentUserId(), correction));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'DIETITIAN')")
    public ApiResponse<LaboratoryReport> update(@PathVariable Long id, @RequestBody LaboratoryReport updates) {
        LaboratoryReport existing = labService.getById(id);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        assertConsentIfNeeded(existing.getPatientUserId());
        return ApiResponse.success(labService.update(id, updates));
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasAnyRole('DOCTOR', 'DIETITIAN')")
    public ApiResponse<LaboratoryReport> verifyReport(
            @PathVariable Long id,
            @RequestBody(required = false) java.util.Map<String, String> body) {
        LaboratoryReport existing = labService.getById(id);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        assertConsentIfNeeded(existing.getPatientUserId());
        var reviewer = securityUtils.getCurrentUser();
        boolean isDoctor = reviewer.getRole() == com.nutrisphere.user.Role.DOCTOR;
        if (isDoctor) {
            existing.setReviewedByDoctor(true);
        }
        existing.setStatus("VERIFIED");
        String defaultNote = isDoctor
            ? "Biomarkers reviewed and medically verified by Dr. " + reviewer.getFullName()
            : "Biomarkers reviewed by clinical dietitian " + reviewer.getFullName() + " for nutritional planning";
        String notes = body != null && body.get("notes") != null && !body.get("notes").isBlank()
            ? body.get("notes").trim()
            : defaultNote;
        existing.setDoctorReviewNotes(notes);
        return ApiResponse.success(labService.update(id, existing));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        LaboratoryReport existing = labService.getById(id);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        labService.delete(id);
        return ApiResponse.success("Deleted", null);
    }
}
