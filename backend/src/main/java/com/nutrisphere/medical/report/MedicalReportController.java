package com.nutrisphere.medical.report;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.file.FileStorageService;
import com.nutrisphere.file.dto.FileUploadResponse;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/medical/reports")
@RequiredArgsConstructor
public class MedicalReportController {
    private final MedicalReportService reportService;
    private final SecurityUtils securityUtils;

    @Autowired(required = false)
    private FileStorageService fileStorageService;

    @GetMapping("/patient/{patientUserId}")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT','ADMIN')")
    public ApiResponse<List<MedicalReport>> getForPatient(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(reportService.getForPatient(patientUserId, securityUtils.getCurrentUserId(), securityUtils.hasRole("PATIENT")));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR','DIETITIAN','PATIENT','ADMIN')")
    public ApiResponse<MedicalReport> getById(@PathVariable Long id) {
        MedicalReport report = reportService.getById(id, securityUtils.getCurrentUserId(), securityUtils.hasRole("PATIENT"));
        securityUtils.assertPatientAccess(report.getPatientUserId());
        return ApiResponse.success(report);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('DOCTOR','PATIENT','ADMIN')")
    public ApiResponse<MedicalReport> create(@RequestBody MedicalReport report) {
        report.setId(null);
        Long currentUserId = securityUtils.getCurrentUserId();
        Long patientUserId = securityUtils.hasRole("PATIENT") ? currentUserId : report.getPatientUserId();
        securityUtils.assertPatientAccess(patientUserId);
        report.setPatientUserId(patientUserId);
        report.setUploadedByUserId(currentUserId);
        return ApiResponse.success(reportService.create(report));
    }

    @PostMapping(value = {"/upload"}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('DOCTOR','PATIENT','ADMIN')")
    @org.springframework.transaction.annotation.Transactional
    public ApiResponse<MedicalReport> uploadReport(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "patientUserId", required = false) Long patientUserId,
            @RequestParam("title") String title,
            @RequestParam(value = "reportType", required = false) String reportType,
            @RequestParam(value = "reportDate", required = false) String reportDateStr,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "notes", required = false) String notes) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Report file is required");
        }
        if (fileStorageService == null) {
            throw new IllegalStateException("File storage service is unavailable");
        }
        Long currentUserId = securityUtils.getCurrentUserId();
        Long targetPatientId = securityUtils.hasRole("PATIENT") ? currentUserId : patientUserId;
        securityUtils.assertPatientAccess(targetPatientId);

        LocalDate parsedDate = (reportDateStr != null && !reportDateStr.isBlank())
                ? LocalDate.parse(reportDateStr.trim()) : LocalDate.now();
        MedicalReport report = MedicalReport.builder()
                .patientUserId(targetPatientId)
                .uploadedByUserId(currentUserId)
                .title(title != null && !title.isBlank() ? title.trim() : file.getOriginalFilename())
                .reportType(reportType)
                .reportDate(parsedDate)
                .description(description)
                .notes(notes)
                .build();
        MedicalReport saved = reportService.create(report);
        FileUploadResponse uploaded = fileStorageService.store(file, currentUserId, "medical", "MEDICAL_REPORT", saved.getId());
        saved.setFilePath(uploaded.getDownloadUrl());
        saved.setFileName(uploaded.getOriginalFilename());
        saved.setFileSize(uploaded.getFileSize());
        return ApiResponse.success(reportService.create(saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN')")
    public ApiResponse<MedicalReport> update(@PathVariable Long id, @RequestBody MedicalReport updates) {
        MedicalReport existing = reportService.getById(id, securityUtils.getCurrentUserId(), false);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        return ApiResponse.success(reportService.update(id, updates, securityUtils.getCurrentUserId(), false));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        MedicalReport existing = reportService.getById(id, securityUtils.getCurrentUserId(), false);
        securityUtils.assertPatientAccess(existing.getPatientUserId());
        reportService.delete(id, securityUtils.getCurrentUserId(), false);
        return ApiResponse.success("Deleted", null);
    }
}
