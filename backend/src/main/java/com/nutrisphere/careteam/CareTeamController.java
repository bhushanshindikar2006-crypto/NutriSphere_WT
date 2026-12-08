package com.nutrisphere.careteam;

import com.nutrisphere.careteam.dto.*;
import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/care-team")
@RequiredArgsConstructor
public class CareTeamController {

    private final CareTeamService careTeamService;
    private final SecurityUtils securityUtils;

    /**
     * 1. Patient Care Team Overview (Assigned doctor, dietitian, unread counts, next appts)
     */
    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('PATIENT', 'ADMIN')")
    public ApiResponse<CareTeamOverviewResponse> getMyCareTeamOverview() {
        Long patientUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.getCareTeamOverview(patientUserId));
    }

    @GetMapping("/overview/{patientUserId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<CareTeamOverviewResponse> getPatientCareTeamOverview(@PathVariable Long patientUserId) {
        securityUtils.assertPatientAccess(patientUserId);
        return ApiResponse.success(careTeamService.getCareTeamOverview(patientUserId));
    }

    /**
     * 2. Messaging: Get messages between patient and clinician
     */
    @GetMapping("/messages")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<List<ChatMessageDto>> getMessages(
            @RequestParam("targetUserId") Long targetUserId
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.getMessages(currentUserId, targetUserId));
    }

    /**
     * 3. Messaging: Send message
     */
    @PostMapping("/messages")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN')")
    public ApiResponse<ChatMessageDto> sendMessage(
            @Valid @RequestBody SendMessageRequest req
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.sendMessage(currentUserId, req));
    }

    /**
     * 4. Messaging: Mark messages as read
     */
    @PostMapping("/messages/read")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN')")
    public ApiResponse<Map<String, String>> markRead(
            @RequestParam("senderUserId") Long senderUserId
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        careTeamService.markMessagesRead(currentUserId, senderUserId);
        return ApiResponse.success(Map.of("message", "Messages marked as read"));
    }

    /**
     * 5. Messaging: Get unread count
     */
    @GetMapping("/messages/unread-counts")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN')")
    public ApiResponse<Map<String, Object>> getUnreadCounts() {
        Long currentUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.getUnreadCounts(currentUserId));
    }

    @GetMapping("/inbox")
    @PreAuthorize("hasAnyRole('DOCTOR', 'DIETITIAN')")
    public ApiResponse<List<ClinicianInboxConversationDto>> getClinicianInbox() {
        Long currentUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.getClinicianInbox(currentUserId));
    }

    /**
     * 6. Appointments: Get list
     */
    @GetMapping("/appointments")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<List<AppointmentDto>> getAppointments(
            @RequestParam(value = "status", required = false) String status
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.getAppointments(currentUserId, status));
    }

    /**
     * 7. Appointments: Book appointment with assigned clinician
     */
    @PostMapping("/appointments")
    @PreAuthorize("hasRole('PATIENT')")
    public ApiResponse<AppointmentDto> bookAppointment(
            @Valid @RequestBody BookAppointmentRequest req
    ) {
        Long patientUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.bookAppointment(patientUserId, req));
    }

    /**
     * 8. Appointments: Cancel appointment
     */
    @PutMapping("/appointments/{id}/cancel")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN')")
    public ApiResponse<AppointmentDto> cancelAppointment(
            @PathVariable Long id,
            @Valid @RequestBody CancelAppointmentRequest req
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.cancelAppointment(currentUserId, id, req));
    }

    /**
     * 9. Appointments: Reschedule appointment
     */
    @PutMapping("/appointments/{id}/reschedule")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN')")
    public ApiResponse<AppointmentDto> rescheduleAppointment(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        String dateStr = body.get("appointmentDate");
        if (dateStr == null || dateStr.isBlank()) {
            throw new IllegalArgumentException("appointmentDate is required");
        }
        LocalDateTime newDate = LocalDateTime.parse(dateStr);
        String reason = body.get("reason");
        return ApiResponse.success(careTeamService.rescheduleAppointment(currentUserId, id, newDate, reason));
    }

    /**
     * 10. Clinical Instructions: Get list
     */
    @GetMapping("/instructions")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<List<ClinicalInstructionDto>> getInstructions(
            @RequestParam(value = "patientUserId", required = false) Long targetPatientId
    ) {
        Long currentUserId = securityUtils.getCurrentUserId();
        Long effectivePatientId;
        if (securityUtils.hasRole("PATIENT")) {
            effectivePatientId = currentUserId;
        } else {
            effectivePatientId = targetPatientId != null ? targetPatientId : currentUserId;
            securityUtils.assertPatientAccess(effectivePatientId);
        }
        return ApiResponse.success(careTeamService.getInstructions(effectivePatientId));
    }

    /**
     * 11. Clinical Instructions: Create instruction for patient
     */
    @PostMapping("/instructions")
    @PreAuthorize("hasAnyRole('DOCTOR', 'DIETITIAN', 'ADMIN')")
    public ApiResponse<ClinicalInstructionDto> createInstruction(
            @Valid @RequestBody CreateInstructionRequest req
    ) {
        Long authorUserId = securityUtils.getCurrentUserId();
        return ApiResponse.success(careTeamService.createInstruction(authorUserId, req));
    }
}

