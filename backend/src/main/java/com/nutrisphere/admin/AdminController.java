package com.nutrisphere.admin;

import com.nutrisphere.admin.dto.PendingVerificationDto;
import com.nutrisphere.audit.AuditLog;
import com.nutrisphere.audit.AuditLogRepository;
import com.nutrisphere.audit.AuditService;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final SecurityUtils securityUtils;

    @Autowired(required = false)
    private AuditLogRepository auditLogRepo;
    @Autowired(required = false)
    private PlatformConfigRepository configRepo;
    @Autowired(required = false)
    private AuditService auditService;
    @Autowired(required = false)
    private UserRepository userRepository;

    @GetMapping("/pending-verifications")
    public ApiResponse<List<PendingVerificationDto>> getPendingVerifications() {
        return ApiResponse.success(adminService.getPendingVerifications());
    }

    @PostMapping("/approve/{userId}")
    public ApiResponse<String> approveVerification(@PathVariable Long userId) {
        adminService.approveVerification(userId, securityUtils.getCurrentUserId());
        return ApiResponse.success("Credentials approved successfully. User account is now ACTIVE.", null);
    }

    @PostMapping("/reject/{userId}")
    public ApiResponse<String> rejectVerification(
            @PathVariable Long userId,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null && body.containsKey("reason") ? body.get("reason") : "Credentials could not be verified";
        adminService.rejectVerification(userId, reason, securityUtils.getCurrentUserId());
        return ApiResponse.success("Application rejected and account marked SUSPENDED.", null);
    }

    @GetMapping("/stats")
    public ApiResponse<Map<String, Object>> getSystemStats() {
        return ApiResponse.success(adminService.getSystemStats());
    }

    @GetMapping("/users")
    public ApiResponse<List<Map<String, Object>>> getAllUsers() {
        return ApiResponse.success(adminService.getAllUsers());
    }

    @PutMapping("/users/{userId}/status")
    public ApiResponse<Map<String, Object>> updateUserStatus(
            @PathVariable Long userId,
            @RequestBody Map<String, String> body) {
        String status = body != null ? body.get("status") : null;
        return ApiResponse.success(adminService.updateUserStatus(userId, status, securityUtils.getCurrentUserId()));
    }

    @PutMapping("/users/{userId}/role")
    public ApiResponse<Map<String, Object>> updateUserRole(
            @PathVariable Long userId,
            @RequestBody Map<String, String> body) {
        String role = body != null ? body.get("role") : null;
        return ApiResponse.success(adminService.updateUserRole(userId, role, securityUtils.getCurrentUserId()));
    }

    @GetMapping("/audit-logs")
    public ApiResponse<Page<AuditLog>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        PageRequest pr = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        boolean hasExtraFilters = (action != null && !action.isBlank())
            || (entityType != null && !entityType.isBlank())
            || from != null || to != null;
        if (hasExtraFilters) {
            return ApiResponse.success(auditLogRepo.findFiltered(
                userId,
                (action != null && !action.isBlank()) ? action.trim() : null,
                (entityType != null && !entityType.isBlank()) ? entityType.trim() : null,
                from, to, pr));
        }
        if (userId != null) {
            return ApiResponse.success(auditLogRepo.findByUserId(userId, pr));
        }
        return ApiResponse.success(auditLogRepo.findAll(pr));
    }

    @GetMapping("/system-health")
    public ApiResponse<Map<String, Object>> getSystemHealth() {
        Runtime rt = Runtime.getRuntime();
        long totalMb = rt.totalMemory() / (1024 * 1024);
        long freeMb = rt.freeMemory() / (1024 * 1024);
        long maxMb = rt.maxMemory() / (1024 * 1024);
        long usedMb = totalMb - freeMb;
        long uptimeSec = ManagementFactory.getRuntimeMXBean().getUptime() / 1000L;

        long dbUsersCount = -1;
        String dbStatus = "UNKNOWN";
        try {
            if (userRepository != null) {
                dbUsersCount = userRepository.count();
                dbStatus = "UP";
            }
        } catch (Exception e) {
            dbStatus = "DOWN";
        }

        Map<String, Object> health = new LinkedHashMap<>();
        health.put("status", "UP".equals(dbStatus) ? "HEALTHY" : "DEGRADED");
        health.put("timestamp", LocalDateTime.now().toString());
        health.put("databaseStatus", dbStatus);
        health.put("totalUserRecords", dbUsersCount);
        health.put("jvmUsedMemoryMb", usedMb);
        health.put("jvmMaxMemoryMb", maxMb);
        health.put("availableProcessors", rt.availableProcessors());
        health.put("uptimeSeconds", uptimeSec);
        health.put("referenceDatasets", List.of("ICMR-NIN-2020-v1.0", "IFCT-2017-v1"));
        health.put("scheduledJobs", List.of(
            "runMealAndHydrationReminders (08:00, 13:00, 19:00 IST)",
            "runWeeklyProgressReports (Mon 09:00 IST)",
            "runReassessmentTriggers (Hourly :30 IST)"
        ));
        return ApiResponse.success(health);
    }

    @GetMapping("/config")
    public ApiResponse<List<PlatformConfig>> getConfigs() {
        return ApiResponse.success(configRepo != null ? configRepo.findAll(Sort.by("configKey")) : List.of());
    }

    @PutMapping("/config")
    public ApiResponse<PlatformConfig> upsertConfig(@RequestBody Map<String, String> body) {
        if (configRepo == null) {
            throw new IllegalStateException("Platform configuration repository is unavailable");
        }
        String key = body.get("configKey");
        if (key == null || key.isBlank()) {
            throw new com.nutrisphere.exception.BadRequestException("configKey is required");
        }
        PlatformConfig cfg = configRepo.findById(key.trim()).orElse(PlatformConfig.builder().configKey(key.trim()).build());
        if (body.containsKey("configValue")) cfg.setConfigValue(body.get("configValue"));
        if (body.containsKey("description")) cfg.setDescription(body.get("description"));
        cfg.setUpdatedByUserId(securityUtils.getCurrentUserId());
        cfg.setUpdatedAt(LocalDateTime.now());
        PlatformConfig saved = configRepo.save(cfg);
        if (auditService != null) {
            auditService.log(securityUtils.getCurrentUserId(), "UPDATE_CONFIG", "PLATFORM_CONFIG", null, "Updated config key: " + key);
        }
        return ApiResponse.success(saved);
    }
}
