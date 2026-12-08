package com.nutrisphere.careteam;

import com.nutrisphere.assignment.DietitianPatient;
import com.nutrisphere.assignment.DietitianPatientRepository;
import com.nutrisphere.assignment.DoctorPatient;
import com.nutrisphere.assignment.DoctorPatientRepository;
import com.nutrisphere.careteam.dto.*;
import com.nutrisphere.dietitian.DietitianProfile;
import com.nutrisphere.dietitian.DietitianRepository;
import com.nutrisphere.doctor.DoctorProfile;
import com.nutrisphere.doctor.DoctorRepository;
import com.nutrisphere.exception.ForbiddenException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.medical.consultation.Consultation;
import com.nutrisphere.medical.consultation.ConsultationRepository;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.notification.NotificationType;
import com.nutrisphere.nutrition.dietplan.DailyMealReview;
import com.nutrisphere.nutrition.dietplan.DailyMealReviewRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CareTeamService {

    private final DoctorPatientRepository doctorPatientRepo;
    private final DietitianPatientRepository dietitianPatientRepo;
    private final UserRepository userRepo;
    private final DoctorRepository doctorRepo;
    private final DietitianRepository dietitianRepo;
    private final ChatMessageRepository chatMessageRepo;
    private final AppointmentRepository appointmentRepo;
    private final ClinicalInstructionRepository instructionRepo;
    private final DailyMealReviewRepository dailyReviewRepo;
    private final ConsultationRepository consultationRepo;
    private final NotificationService notificationService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.nutrisphere.patient.PatientRepository patientRepo;

    /**
     * 1. Get care team overview for a patient.
     */
    @Transactional(readOnly = true)
    public CareTeamOverviewResponse getCareTeamOverview(Long patientUserId) {
        CareTeamMemberDto assignedDoctor = null;
        CareTeamMemberDto assignedDietitian = null;
        int unreadDocCount = 0;
        int unreadDietitianCount = 0;

        // Fetch assigned doctor
        List<DoctorPatient> docAssignments = doctorPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId);
        if (!docAssignments.isEmpty()) {
            DoctorPatient dp = docAssignments.get(0);
            Optional<User> docUser = userRepo.findById(dp.getDoctorUserId());
            if (docUser.isPresent()) {
                User u = docUser.get();
                Optional<DoctorProfile> p = doctorRepo.findByUserId(u.getId());
                assignedDoctor = CareTeamMemberDto.builder()
                        .userId(u.getId())
                        .fullName(u.getFullName().startsWith("Dr.") ? u.getFullName() : "Dr. " + u.getFullName())
                        .role("DOCTOR")
                        .specialization(p.map(DoctorProfile::getSpecialization).orElse(null))
                        .qualifications(p.map(DoctorProfile::getDegree).orElse(null))
                        .institution(p.map(DoctorProfile::getHospitalName).orElse(null))
                        .address(p.map(DoctorProfile::getHospitalAddress).orElse(null))
                        .email(u.getEmail())
                        .phoneNumber(u.getPhoneNumber())
                        .profileImageUrl(u.getProfileImageUrl())
                        .assignedDate(dp.getAssignedDate())
                        .status(u.getStatus() != null ? u.getStatus().name() : "ACTIVE")
                        .licenseNumber(p.map(DoctorProfile::getLicenseNumber).orElse(null))
                        .bio(p.map(DoctorProfile::getBio).orElse(null))
                        .yearsExperience(p.map(DoctorProfile::getYearsExperience).orElse(null))
                        .consultationFee(p.map(DoctorProfile::getConsultationFee).orElse(null))
                        .build();

                unreadDocCount = (int) chatMessageRepo.countByRecipientUserIdAndSenderUserIdAndReadFalse(patientUserId, u.getId());
            }
        }

        // Fetch assigned dietitian
        List<DietitianPatient> dietAssignments = dietitianPatientRepo.findByPatientUserIdAndActiveTrue(patientUserId);
        if (!dietAssignments.isEmpty()) {
            DietitianPatient dp = dietAssignments.get(0);
            Optional<User> dietUser = userRepo.findById(dp.getDietitianUserId());
            if (dietUser.isPresent()) {
                User u = dietUser.get();
                Optional<DietitianProfile> p = dietitianRepo.findByUserId(u.getId());
                assignedDietitian = CareTeamMemberDto.builder()
                        .userId(u.getId())
                        .fullName(u.getFullName())
                        .role("DIETITIAN")
                        .specialization(p.map(DietitianProfile::getSpecialization).orElse(null))
                        .qualifications(p.map(DietitianProfile::getDegree).orElse(null))
                        .institution(p.map(DietitianProfile::getClinicName).orElse(null))
                        .address(p.map(DietitianProfile::getClinicAddress).orElse(null))
                        .email(u.getEmail())
                        .phoneNumber(u.getPhoneNumber())
                        .profileImageUrl(u.getProfileImageUrl())
                        .assignedDate(dp.getAssignedDate())
                        .status(u.getStatus() != null ? u.getStatus().name() : "ACTIVE")
                        .licenseNumber(p.map(DietitianProfile::getLicenseNumber).orElse(null))
                        .bio(p.map(DietitianProfile::getBio).orElse(null))
                        .yearsExperience(p.map(DietitianProfile::getYearsExperience).orElse(null))
                        .consultationFee(p.map(DietitianProfile::getConsultationFee).orElse(null))
                        .build();

                unreadDietitianCount = (int) chatMessageRepo.countByRecipientUserIdAndSenderUserIdAndReadFalse(patientUserId, u.getId());
            }
        }

        int upcomingAppts = (int) appointmentRepo.countByPatientUserIdAndStatus(patientUserId, "UPCOMING");
        int activeInstructions = (int) instructionRepo.countByPatientUserId(patientUserId);

        return CareTeamOverviewResponse.builder()
                .assignedDoctor(assignedDoctor)
                .assignedDietitian(assignedDietitian)
                .unreadMessagesDoctorCount(unreadDocCount)
                .unreadMessagesDietitianCount(unreadDietitianCount)
                .upcomingAppointmentsCount(upcomingAppts)
                .activeInstructionsCount(activeInstructions)
                .build();
    }

    /**
     * 2. Get 1-to-1 message history between patient and clinician.
     */
    @Transactional(readOnly = true)
    public List<ChatMessageDto> getMessages(Long currentUserId, Long targetUserId) {
        User currentUser = userRepo.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", currentUserId));
        User targetUser = userRepo.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", targetUserId));

        Long patientId;
        Long clinicianId;

        if (currentUser.getRole() == Role.PATIENT) {
            patientId = currentUserId;
            clinicianId = targetUserId;
            assertClinicianAssignedToPatient(patientId, clinicianId, targetUser.getRole());
        } else if (currentUser.getRole() == Role.DOCTOR || currentUser.getRole() == Role.DIETITIAN) {
            patientId = targetUserId;
            clinicianId = currentUserId;
            assertClinicianAssignedToPatient(patientId, clinicianId, currentUser.getRole());
        } else {
            throw new ForbiddenException("Only patients and their assigned clinicians may view care team conversations.");
        }

        List<ChatMessage> list = chatMessageRepo.findByPatientUserIdAndClinicianUserIdOrderByCreatedAtAsc(patientId, clinicianId);

        Map<Long, User> userCache = new HashMap<>();
        userCache.put(currentUser.getId(), currentUser);
        userCache.put(targetUser.getId(), targetUser);

        return list.stream().map(m -> {
            User sender = userCache.computeIfAbsent(m.getSenderUserId(), id -> userRepo.findById(id).orElse(null));
            User recipient = userCache.computeIfAbsent(m.getRecipientUserId(), id -> userRepo.findById(id).orElse(null));

            return ChatMessageDto.builder()
                    .id(m.getId())
                    .patientUserId(m.getPatientUserId())
                    .clinicianUserId(m.getClinicianUserId())
                    .senderUserId(m.getSenderUserId())
                    .senderName(sender != null ? sender.getFullName() : "User " + m.getSenderUserId())
                    .senderRole(sender != null ? sender.getRole().name() : "USER")
                    .recipientUserId(m.getRecipientUserId())
                    .recipientName(recipient != null ? recipient.getFullName() : "User " + m.getRecipientUserId())
                    .content(m.getContent())
                    .isRead(m.isRead())
                    .readAt(m.getReadAt())
                    .sentAt(m.getCreatedAt())
                    .isFromCurrentUser(m.getSenderUserId().equals(currentUserId))
                    .build();
        }).collect(Collectors.toList());
    }

    /**
     * 3. Send a message enforcing strict assignment rules.
     */
    @Transactional
    public ChatMessageDto sendMessage(Long senderUserId, SendMessageRequest req) {
        User sender = userRepo.findById(senderUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", senderUserId));
        User recipient = userRepo.findById(req.getRecipientUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Recipient", req.getRecipientUserId()));

        Long patientId;
        Long clinicianId;
        Role clinicianRole;

        if (sender.getRole() == Role.PATIENT) {
            patientId = senderUserId;
            clinicianId = recipient.getId();
            clinicianRole = recipient.getRole();
            assertClinicianAssignedToPatient(patientId, clinicianId, clinicianRole);
        } else if (sender.getRole() == Role.DOCTOR || sender.getRole() == Role.DIETITIAN) {
            patientId = recipient.getId();
            clinicianId = senderUserId;
            clinicianRole = sender.getRole();
            assertClinicianAssignedToPatient(patientId, clinicianId, clinicianRole);
        } else {
            throw new ForbiddenException("Only patients and their assigned clinicians may exchange care team messages.");
        }

        ChatMessage message = ChatMessage.builder()
                .patientUserId(patientId)
                .clinicianUserId(clinicianId)
                .senderUserId(senderUserId)
                .recipientUserId(recipient.getId())
                .clinicianRole(clinicianRole)
                .content(req.getContent().trim())
                .read(false)
                .build();

        ChatMessage saved = chatMessageRepo.save(message);

        // Deliver Notification asynchronously to recipient
        String preview = saved.getContent().length() > 80
                ? saved.getContent().substring(0, 80) + "..."
                : saved.getContent();
        notificationService.send(
                recipient.getId(),
                NotificationType.GENERAL,
                "New message from " + sender.getFullName(),
                preview,
                "CHAT_MESSAGE",
                saved.getId()
        );

        return ChatMessageDto.builder()
                .id(saved.getId())
                .patientUserId(saved.getPatientUserId())
                .clinicianUserId(saved.getClinicianUserId())
                .senderUserId(saved.getSenderUserId())
                .senderName(sender.getFullName())
                .senderRole(sender.getRole().name())
                .recipientUserId(saved.getRecipientUserId())
                .recipientName(recipient.getFullName())
                .content(saved.getContent())
                .isRead(false)
                .sentAt(saved.getCreatedAt())
                .isFromCurrentUser(true)
                .build();
    }

    /**
     * 4. Mark conversation messages as read.
     */
    @Transactional
    public void markMessagesRead(Long currentUserId, Long senderUserId) {
        chatMessageRepo.markConversationRead(currentUserId, senderUserId, LocalDateTime.now());
    }

    /**
     * 5. Get unread counts grouped by sender.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getUnreadCounts(Long currentUserId) {
        long totalUnread = chatMessageRepo.countByRecipientUserIdAndReadFalse(currentUserId);
        Map<String, Object> map = new HashMap<>();
        map.put("totalUnread", totalUnread);
        return map;
    }

    /**
     * 5b. Clinician Inbox: Assigned patients + conversation summaries ordered by unread & recency.
     */
    @Transactional(readOnly = true)
    public List<ClinicianInboxConversationDto> getClinicianInbox(Long clinicianUserId) {
        User clinician = userRepo.findById(clinicianUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", clinicianUserId));
        if (clinician.getRole() != Role.DOCTOR && clinician.getRole() != Role.DIETITIAN) {
            throw new ForbiddenException("Clinician inbox is only available to doctors and dietitians.");
        }

        Set<Long> patientIds = new LinkedHashSet<>();
        if (clinician.getRole() == Role.DOCTOR) {
            doctorPatientRepo.findByDoctorUserIdAndActiveTrue(clinicianUserId)
                    .forEach(dp -> patientIds.add(dp.getPatientUserId()));
        } else {
            dietitianPatientRepo.findByDietitianUserIdAndActiveTrue(clinicianUserId)
                    .forEach(dp -> patientIds.add(dp.getPatientUserId()));
        }

        List<ChatMessage> allMessages = chatMessageRepo.findByClinicianUserIdOrderByCreatedAtDesc(clinicianUserId);
        Map<Long, List<ChatMessage>> msgsByPatient = new LinkedHashMap<>();
        if (allMessages != null) {
            for (ChatMessage m : allMessages) {
                if (m.getPatientUserId() != null) {
                    patientIds.add(m.getPatientUserId());
                    msgsByPatient.computeIfAbsent(m.getPatientUserId(), k -> new ArrayList<>()).add(m);
                }
            }
        }

        List<ClinicianInboxConversationDto> inbox = new ArrayList<>();
        for (Long pid : patientIds) {
            User patient = userRepo.findById(pid).orElse(null);
            if (patient == null) continue;
            Long profileId = patientRepo != null
                    ? patientRepo.findByUserId(pid).map(com.nutrisphere.patient.PatientProfile::getId).orElse(null)
                    : null;

            List<ChatMessage> thread = msgsByPatient.getOrDefault(pid, Collections.emptyList());
            ChatMessage latest = thread.isEmpty() ? null : thread.get(0);
            String latestSenderRole = null;
            if (latest != null) {
                if (Objects.equals(latest.getSenderUserId(), clinicianUserId)) {
                    latestSenderRole = clinician.getRole().name();
                } else {
                    latestSenderRole = patient.getRole() != null ? patient.getRole().name() : "PATIENT";
                }
            }
            long unreadCount = thread.stream()
                    .filter(m -> !m.isRead() && Objects.equals(m.getRecipientUserId(), clinicianUserId))
                    .count();

            inbox.add(ClinicianInboxConversationDto.builder()
                    .patientUserId(pid)
                    .patientProfileId(profileId)
                    .patientName(patient.getFullName())
                    .patientEmail(patient.getEmail())
                    .lastMessage(latest != null ? latest.getContent() : null)
                    .lastMessageSenderId(latest != null ? latest.getSenderUserId() : null)
                    .lastMessageSenderRole(latestSenderRole)
                    .lastSentAt(latest != null ? latest.getCreatedAt() : null)
                    .unreadCount(unreadCount)
                    .totalMessages(thread.size())
                    .build());
        }

        inbox.sort((a, b) -> {
            int unreadCmp = Long.compare(b.getUnreadCount() > 0 ? 1 : 0, a.getUnreadCount() > 0 ? 1 : 0);
            if (unreadCmp != 0) return unreadCmp;
            if (b.getLastSentAt() != null && a.getLastSentAt() != null) {
                return b.getLastSentAt().compareTo(a.getLastSentAt());
            }
            if (b.getLastSentAt() != null) return 1;
            if (a.getLastSentAt() != null) return -1;
            String nameA = a.getPatientName() != null ? a.getPatientName() : "";
            String nameB = b.getPatientName() != null ? b.getPatientName() : "";
            return nameA.compareToIgnoreCase(nameB);
        });

        return inbox;
    }

    /**
     * 6. Get appointments for patient or clinician.
     */
    @Transactional(readOnly = true)
    public List<AppointmentDto> getAppointments(Long currentUserId, String statusFilter) {
        User u = userRepo.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", currentUserId));

        List<Appointment> list;
        if (u.getRole() == Role.PATIENT) {
            list = appointmentRepo.findByPatientUserIdOrderByAppointmentDateDesc(currentUserId);
        } else {
            list = appointmentRepo.findByClinicianUserIdOrderByAppointmentDateDesc(currentUserId);
        }

        if (statusFilter != null && !statusFilter.isBlank() && !statusFilter.equalsIgnoreCase("ALL")) {
            list = list.stream()
                    .filter(a -> a.getStatus().equalsIgnoreCase(statusFilter))
                    .collect(Collectors.toList());
        }

        return list.stream().map(this::toAppointmentDto).collect(Collectors.toList());
    }

    /**
     * 7. Book an appointment with an assigned clinician.
     */
    @Transactional
    public AppointmentDto bookAppointment(Long patientUserId, BookAppointmentRequest req) {
        if (req.getAppointmentDate() == null || req.getAppointmentDate().isBefore(LocalDateTime.now())) {
            throw new com.nutrisphere.exception.BadRequestException("Appointment date must be in the future.");
        }
        User patient = userRepo.findById(patientUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient", patientUserId));
        User clinician = userRepo.findById(req.getClinicianUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Clinician", req.getClinicianUserId()));
        if (clinician.getStatus() != null && clinician.getStatus() != com.nutrisphere.common.enums.Status.ACTIVE) {
            throw new com.nutrisphere.exception.BadRequestException("Selected clinician account is not active.");
        }

        assertClinicianAssignedToPatient(patientUserId, clinician.getId(), clinician.getRole());

        var conflicts = appointmentRepo.findByClinicianUserIdAndAppointmentDateBetweenAndStatusNot(
                clinician.getId(),
                req.getAppointmentDate().minusMinutes(29),
                req.getAppointmentDate().plusMinutes(29),
                "CANCELLED");
        if (conflicts != null && !conflicts.isEmpty()) {
            throw new com.nutrisphere.exception.BadRequestException("Clinician already has a scheduled appointment within 30 minutes of this time.");
        }

        String type = req.getAppointmentType() != null && !req.getAppointmentType().isBlank()
                ? req.getAppointmentType()
                : "TELECONSULTATION";

        String meetingLink = null;

        String location = req.getLocation();
        if (location == null || location.isBlank()) {
            if (clinician.getRole() == Role.DOCTOR) {
                location = doctorRepo.findByUserId(clinician.getId())
                        .map(DoctorProfile::getHospitalName).orElse(null);
            } else {
                location = dietitianRepo.findByUserId(clinician.getId())
                        .map(DietitianProfile::getClinicName).orElse(null);
            }
        }

        Appointment appt = Appointment.builder()
                .patientUserId(patientUserId)
                .clinicianUserId(clinician.getId())
                .clinicianRole(clinician.getRole())
                .appointmentDate(req.getAppointmentDate())
                .appointmentType(type)
                .status("UPCOMING")
                .meetingLink(meetingLink)
                .location(location)
                .reason(req.getReason() != null ? req.getReason() : "Routine Health & Nutrition Follow-up")
                .build();

        Appointment saved = appointmentRepo.save(appt);

        // Notify clinician
        notificationService.send(
                clinician.getId(),
                NotificationType.CONSULTATION,
                "New Appointment Scheduled",
                patient.getFullName() + " scheduled a " + type + " for " + req.getAppointmentDate().toString().replace("T", " at "),
                "APPOINTMENT",
                saved.getId()
        );

        return toAppointmentDto(saved);
    }

    /**
     * 8. Cancel an appointment.
     */
    @Transactional
    public AppointmentDto cancelAppointment(Long currentUserId, Long appointmentId, CancelAppointmentRequest req) {
        Appointment appt = appointmentRepo.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", appointmentId));

        if (!appt.getPatientUserId().equals(currentUserId) && !appt.getClinicianUserId().equals(currentUserId)) {
            throw new ForbiddenException("You are not authorized to cancel this appointment.");
        }

        if ("CANCELLED".equalsIgnoreCase(appt.getStatus())) {
            throw new IllegalStateException("Appointment is already cancelled.");
        }

        appt.setStatus("CANCELLED");
        appt.setCancellationReason(req.getReason());
        appt.setCancelledAt(LocalDateTime.now());
        Appointment saved = appointmentRepo.save(appt);

        // Notify the counterparty
        Long notifyUserId = currentUserId.equals(appt.getPatientUserId())
                ? appt.getClinicianUserId()
                : appt.getPatientUserId();

        notificationService.send(
                notifyUserId,
                NotificationType.CONSULTATION,
                "Appointment Cancelled",
                "Appointment scheduled for " + appt.getAppointmentDate().toString().replace("T", " at ") + " has been cancelled: " + req.getReason(),
                "APPOINTMENT",
                saved.getId()
        );

        return toAppointmentDto(saved);
    }

    /**
     * 9. Reschedule an appointment.
     */
    @Transactional
    public AppointmentDto rescheduleAppointment(Long currentUserId, Long appointmentId, LocalDateTime newDate, String reason) {
        if (newDate == null || newDate.isBefore(LocalDateTime.now())) {
            throw new com.nutrisphere.exception.BadRequestException("Rescheduled date must be in the future.");
        }
        Appointment appt = appointmentRepo.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", appointmentId));

        if (!appt.getPatientUserId().equals(currentUserId) && !appt.getClinicianUserId().equals(currentUserId)) {
            throw new ForbiddenException("You are not authorized to reschedule this appointment.");
        }
        if ("CANCELLED".equalsIgnoreCase(appt.getStatus()) || "COMPLETED".equalsIgnoreCase(appt.getStatus())) {
            throw new com.nutrisphere.exception.BadRequestException("Cancelled or completed appointments cannot be rescheduled.");
        }

        var conflicts = appointmentRepo.findByClinicianUserIdAndAppointmentDateBetweenAndStatusNot(
                appt.getClinicianUserId(),
                newDate.minusMinutes(29),
                newDate.plusMinutes(29),
                "CANCELLED");
        if (conflicts != null && conflicts.stream().anyMatch(c -> !Objects.equals(c.getId(), appt.getId()))) {
            throw new com.nutrisphere.exception.BadRequestException("Clinician already has another appointment within 30 minutes of this time.");
        }

        appt.setAppointmentDate(newDate);
        appt.setStatus("UPCOMING");
        if (reason != null && !reason.isBlank()) {
            appt.setClinicalNotes(appt.getClinicalNotes() != null
                    ? appt.getClinicalNotes() + " | Rescheduled: " + reason
                    : "Rescheduled: " + reason);
        }
        Appointment saved = appointmentRepo.save(appt);

        Long notifyUserId = currentUserId.equals(appt.getPatientUserId())
                ? appt.getClinicianUserId()
                : appt.getPatientUserId();

        notificationService.send(
                notifyUserId,
                NotificationType.CONSULTATION,
                "Appointment Rescheduled",
                "Appointment has been rescheduled to " + newDate.toString().replace("T", " at "),
                "APPOINTMENT",
                saved.getId()
        );

        return toAppointmentDto(saved);
    }

    /**
     * 10. Get all clinical instructions for a patient, aggregating direct instructions,
     * daily review notes, and consultation advice.
     */
    @Transactional(readOnly = true)
    public List<ClinicalInstructionDto> getInstructions(Long patientUserId) {
        List<ClinicalInstructionDto> result = new ArrayList<>();

        Map<Long, User> userCache = new HashMap<>();

        // 1. Direct instructions from clinical_instructions
        List<ClinicalInstruction> directList = instructionRepo.findByPatientUserIdOrderByCreatedAtDesc(patientUserId);
        for (ClinicalInstruction ci : directList) {
            User authorUser = ci.getAuthorUserId() != null
                    ? userCache.computeIfAbsent(ci.getAuthorUserId(), id -> userRepo.findById(id).orElse(null))
                    : null;
            String authorName = authorUser != null
                    ? (ci.getAuthorRole() == Role.DOCTOR ? "Dr. " + authorUser.getFullName() : authorUser.getFullName() + " (Dietitian)")
                    : "Attending Clinician";

            result.add(ClinicalInstructionDto.builder()
                    .id(ci.getId())
                    .patientUserId(ci.getPatientUserId())
                    .authorUserId(ci.getAuthorUserId())
                    .authorName(authorName)
                    .authorRole(ci.getAuthorRole().name())
                    .title(ci.getTitle())
                    .category(ci.getCategory())
                    .instructionDetails(ci.getInstructionDetails())
                    .relatedDate(ci.getRelatedDate())
                    .relatedContext(ci.getRelatedContext())
                    .priority(ci.getPriority())
                    .createdAt(ci.getCreatedAt())
                    .source("INSTRUCTION")
                    .build());
        }

        // 2. Aggregate from DailyMealReview where clinicalNotes is present
        List<DailyMealReview> reviews = dailyReviewRepo.findByPatientUserIdOrderByPlanDateDesc(patientUserId);
        for (DailyMealReview r : reviews) {
            if (r.getClinicalNotes() != null && !r.getClinicalNotes().isBlank()) {
                String roleStr = r.getReviewerRole() != null ? r.getReviewerRole() : "DIETITIAN";
                String authorName = r.getReviewerName() != null ? r.getReviewerName() : "Care Team Clinician";

                result.add(ClinicalInstructionDto.builder()
                        .id(100000L + r.getId()) // composite offset to avoid ID clash
                        .patientUserId(r.getPatientUserId())
                        .authorUserId(r.getReviewerUserId() != null ? r.getReviewerUserId() : 0L)
                        .authorName(authorName)
                        .authorRole(roleStr)
                        .title("Daily Nutrition Plan Directive — " + r.getPlanDate())
                        .category("DIETARY_PRECAUTION")
                        .instructionDetails(r.getClinicalNotes())
                        .relatedDate(r.getPlanDate())
                        .relatedContext("Diet Plan Day Verification (" + r.getStatus() + ")")
                        .priority("NORMAL")
                        .createdAt(r.getReviewedAt() != null ? r.getReviewedAt() : r.getCreatedAt())
                        .source("DAILY_REVIEW")
                        .build());
            }
        }

        // 3. Aggregate from Consultations where dietary directives or clinical notes are present
        List<Consultation> consultations = consultationRepo.findByPatientUserIdOrderByConsultationDateDesc(patientUserId);
        for (Consultation c : consultations) {
            String notes = c.getClinicalNotes();
            String dietary = c.getDietaryDirectives();
            String followUp = c.getFollowUpInstructions();

            StringBuilder sb = new StringBuilder();
            if (dietary != null && !dietary.isBlank()) sb.append("Dietary Directive: ").append(dietary).append("\n");
            if (notes != null && !notes.isBlank()) sb.append("Clinical Note: ").append(notes).append("\n");
            if (followUp != null && !followUp.isBlank()) sb.append("Follow-up: ").append(followUp);

            if (sb.length() > 0) {
                User docUser = c.getDoctorUserId() != null
                        ? userCache.computeIfAbsent(c.getDoctorUserId(), id -> userRepo.findById(id).orElse(null))
                        : null;
                String docName = docUser != null ? "Dr. " + docUser.getFullName() : "Attending Physician";

                result.add(ClinicalInstructionDto.builder()
                        .id(200000L + c.getId())
                        .patientUserId(c.getPatientUserId())
                        .authorUserId(c.getDoctorUserId())
                        .authorName(docName)
                        .authorRole("DOCTOR")
                        .title("Consultation Directive — " + (c.getDiagnosis() != null ? c.getDiagnosis() : "Clinical Review"))
                        .category("MEDICATION_GUIDELINE")
                        .instructionDetails(sb.toString().trim())
                        .relatedDate(c.getConsultationDate() != null ? c.getConsultationDate().toLocalDate() : null)
                        .relatedContext("Medical Consultation (" + (c.getIcdCode() != null ? c.getIcdCode() : "Clinical Encounter") + ")")
                        .priority("HIGH")
                        .createdAt(c.getConsultationDate() != null ? c.getConsultationDate() : c.getCreatedAt())
                        .source("CONSULTATION")
                        .build());
            }
        }

        // Sort descending by date
        result.sort((a, b) -> {
            if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });

        return result;
    }

    /**
     * 11. Create a clinical instruction authored by assigned clinician.
     */
    @Transactional
    public ClinicalInstructionDto createInstruction(Long authorUserId, CreateInstructionRequest req) {
        User author = userRepo.findById(authorUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Author", authorUserId));

        if (author.getRole() != Role.DOCTOR && author.getRole() != Role.DIETITIAN) {
            throw new ForbiddenException("Only licensed physicians and dietitians can author clinical instructions.");
        }

        assertClinicianAssignedToPatient(req.getPatientUserId(), authorUserId, author.getRole());

        ClinicalInstruction ci = ClinicalInstruction.builder()
                .patientUserId(req.getPatientUserId())
                .authorUserId(authorUserId)
                .authorRole(author.getRole())
                .title(req.getTitle().trim())
                .category(req.getCategory() != null ? req.getCategory() : "GENERAL")
                .instructionDetails(req.getInstructionDetails().trim())
                .relatedDate(req.getRelatedDate())
                .relatedContext(req.getRelatedContext())
                .priority(req.getPriority() != null ? req.getPriority() : "NORMAL")
                .build();

        ClinicalInstruction saved = instructionRepo.save(ci);

        // Notify patient
        String authorName = author.getRole() == Role.DOCTOR ? "Dr. " + author.getFullName() : author.getFullName() + " (Dietitian)";
        notificationService.send(
                req.getPatientUserId(),
                NotificationType.CONSULTATION,
                "New Clinical Instruction",
                authorName + " added an instruction: " + saved.getTitle(),
                "CLINICAL_INSTRUCTION",
                saved.getId()
        );

        return ClinicalInstructionDto.builder()
                .id(saved.getId())
                .patientUserId(saved.getPatientUserId())
                .authorUserId(saved.getAuthorUserId())
                .authorName(authorName)
                .authorRole(author.getRole().name())
                .title(saved.getTitle())
                .category(saved.getCategory())
                .instructionDetails(saved.getInstructionDetails())
                .relatedDate(saved.getRelatedDate())
                .relatedContext(saved.getRelatedContext())
                .priority(saved.getPriority())
                .createdAt(saved.getCreatedAt())
                .source("INSTRUCTION")
                .build();
    }

    // --- Helper methods ---

    private void assertClinicianAssignedToPatient(Long patientUserId, Long clinicianUserId, Role role) {
        if (role == Role.DOCTOR) {
            boolean assigned = doctorPatientRepo.existsByDoctorUserIdAndPatientUserIdAndActiveTrue(clinicianUserId, patientUserId);
            if (!assigned) {
                throw new ForbiddenException("Doctor is not actively assigned to this patient.");
            }
        } else if (role == Role.DIETITIAN) {
            boolean assigned = dietitianPatientRepo.existsByDietitianUserIdAndPatientUserIdAndActiveTrue(clinicianUserId, patientUserId);
            if (!assigned) {
                throw new ForbiddenException("Dietitian is not actively assigned to this patient.");
            }
        } else {
            throw new ForbiddenException("Invalid clinician role: " + role);
        }
    }

    private AppointmentDto toAppointmentDto(Appointment a) {
        User patient = userRepo.findById(a.getPatientUserId()).orElse(null);
        User clinician = userRepo.findById(a.getClinicianUserId()).orElse(null);

        String clinicianSpec = "Attending Specialist";
        if (a.getClinicianRole() == Role.DOCTOR) {
            clinicianSpec = doctorRepo.findByUserId(a.getClinicianUserId())
                    .map(DoctorProfile::getSpecialization).orElse("Physician");
        } else if (a.getClinicianRole() == Role.DIETITIAN) {
            clinicianSpec = dietitianRepo.findByUserId(a.getClinicianUserId())
                    .map(DietitianProfile::getSpecialization).orElse("Clinical Dietitian");
        }

        return AppointmentDto.builder()
                .id(a.getId())
                .patientUserId(a.getPatientUserId())
                .patientName(patient != null ? patient.getFullName() : "Patient #" + a.getPatientUserId())
                .clinicianUserId(a.getClinicianUserId())
                .clinicianName(clinician != null
                        ? (a.getClinicianRole() == Role.DOCTOR ? "Dr. " + clinician.getFullName() : clinician.getFullName())
                        : "Clinician #" + a.getClinicianUserId())
                .clinicianRole(a.getClinicianRole().name())
                .clinicianSpecialization(clinicianSpec)
                .clinicianProfileImageUrl(clinician != null ? clinician.getProfileImageUrl() : null)
                .appointmentDate(a.getAppointmentDate())
                .appointmentType(a.getAppointmentType())
                .status(a.getStatus())
                .meetingLink(a.getMeetingLink())
                .location(a.getLocation())
                .reason(a.getReason())
                .clinicalNotes(a.getClinicalNotes())
                .cancellationReason(a.getCancellationReason())
                .cancelledAt(a.getCancelledAt())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
