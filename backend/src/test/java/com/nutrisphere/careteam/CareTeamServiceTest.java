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
import com.nutrisphere.medical.consultation.ConsultationRepository;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.nutrition.dietplan.DailyMealReviewRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CareTeamServiceTest {

    @Mock private DoctorPatientRepository doctorPatientRepo;
    @Mock private DietitianPatientRepository dietitianPatientRepo;
    @Mock private UserRepository userRepo;
    @Mock private DoctorRepository doctorRepo;
    @Mock private DietitianRepository dietitianRepo;
    @Mock private ChatMessageRepository chatMessageRepo;
    @Mock private AppointmentRepository appointmentRepo;
    @Mock private ClinicalInstructionRepository instructionRepo;
    @Mock private DailyMealReviewRepository dailyReviewRepo;
    @Mock private ConsultationRepository consultationRepo;
    @Mock private NotificationService notificationService;

    private CareTeamService service;

    private User patientUser;
    private User doctorUser;
    private User dietitianUser;

    @BeforeEach
    void setUp() {
        service = new CareTeamService(
                doctorPatientRepo,
                dietitianPatientRepo,
                userRepo,
                doctorRepo,
                dietitianRepo,
                chatMessageRepo,
                appointmentRepo,
                instructionRepo,
                dailyReviewRepo,
                consultationRepo,
                notificationService
        );

        patientUser = User.builder()
                .firstName("Aarav")
                .lastName("Sharma")
                .email("aarav@patient.com")
                .role(Role.PATIENT)
                .build();
        patientUser.setId(10L);

        doctorUser = User.builder()
                .firstName("Priya")
                .lastName("Nair")
                .email("priya@doctor.com")
                .role(Role.DOCTOR)
                .build();
        doctorUser.setId(20L);

        dietitianUser = User.builder()
                .firstName("Rohan")
                .lastName("Mehta")
                .email("rohan@dietitian.com")
                .role(Role.DIETITIAN)
                .build();
        dietitianUser.setId(30L);
    }

    @Test
    void getCareTeamOverview_ReturnsAssignedDoctorAndDietitian() {
        DoctorPatient dp = DoctorPatient.builder()
                .doctorUserId(20L)
                .patientUserId(10L)
                .assignedDate(LocalDate.now().minusDays(10))
                .active(true)
                .build();

        DietitianPatient dietP = DietitianPatient.builder()
                .dietitianUserId(30L)
                .patientUserId(10L)
                .assignedDate(LocalDate.now().minusDays(5))
                .active(true)
                .build();

        when(doctorPatientRepo.findByPatientUserIdAndActiveTrue(10L)).thenReturn(List.of(dp));
        when(dietitianPatientRepo.findByPatientUserIdAndActiveTrue(10L)).thenReturn(List.of(dietP));

        when(userRepo.findById(20L)).thenReturn(Optional.of(doctorUser));
        when(userRepo.findById(30L)).thenReturn(Optional.of(dietitianUser));

        DoctorProfile docProfile = DoctorProfile.builder()
                .specialization("Endocrinologist")
                .degree("MBBS, MD")
                .hospitalName("Apollo Hospital")
                .build();
        when(doctorRepo.findByUserId(20L)).thenReturn(Optional.of(docProfile));

        DietitianProfile dietProfile = DietitianProfile.builder()
                .specialization("Clinical Nutritionist")
                .degree("M.Sc. Nutrition")
                .clinicName("NutriCare Clinic")
                .build();
        when(dietitianRepo.findByUserId(30L)).thenReturn(Optional.of(dietProfile));

        when(appointmentRepo.countByPatientUserIdAndStatus(10L, "UPCOMING")).thenReturn(2L);
        when(instructionRepo.countByPatientUserId(10L)).thenReturn(4L);

        CareTeamOverviewResponse res = service.getCareTeamOverview(10L);

        assertNotNull(res);
        assertNotNull(res.getAssignedDoctor());
        assertEquals("Dr. Priya Nair", res.getAssignedDoctor().getFullName());
        assertEquals("Endocrinologist", res.getAssignedDoctor().getSpecialization());

        assertNotNull(res.getAssignedDietitian());
        assertEquals("Rohan Mehta", res.getAssignedDietitian().getFullName());
        assertEquals("Clinical Nutritionist", res.getAssignedDietitian().getSpecialization());

        assertEquals(2, res.getUpcomingAppointmentsCount());
        assertEquals(4, res.getActiveInstructionsCount());
    }

    @Test
    void sendMessage_PatientToAssignedDoctor_Success() {
        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));
        when(userRepo.findById(20L)).thenReturn(Optional.of(doctorUser));
        when(doctorPatientRepo.existsByDoctorUserIdAndPatientUserIdAndActiveTrue(20L, 10L)).thenReturn(true);

        ChatMessage savedMessage = ChatMessage.builder()
                .patientUserId(10L)
                .clinicianUserId(20L)
                .senderUserId(10L)
                .recipientUserId(20L)
                .clinicianRole(Role.DOCTOR)
                .content("Hello doctor, my blood pressure reading this morning is 120/80.")
                .read(false)
                .build();
        savedMessage.setId(101L);
        savedMessage.setCreatedAt(LocalDateTime.now());

        when(chatMessageRepo.save(any(ChatMessage.class))).thenReturn(savedMessage);

        SendMessageRequest req = new SendMessageRequest();
        req.setRecipientUserId(20L);
        req.setContent("Hello doctor, my blood pressure reading this morning is 120/80.");

        ChatMessageDto res = service.sendMessage(10L, req);

        assertNotNull(res);
        assertEquals(101L, res.getId());
        assertEquals("Aarav Sharma", res.getSenderName());
        assertTrue(res.isFromCurrentUser());
        verify(notificationService).send(eq(20L), any(), anyString(), anyString(), eq("CHAT_MESSAGE"), eq(101L));
    }

    @Test
    void sendMessage_PatientToUnassignedDoctor_ThrowsForbidden() {
        User unassignedDoc = User.builder().firstName("Vikram").lastName("Kapoor").role(Role.DOCTOR).build();
        unassignedDoc.setId(99L);

        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));
        when(userRepo.findById(99L)).thenReturn(Optional.of(unassignedDoc));
        when(doctorPatientRepo.existsByDoctorUserIdAndPatientUserIdAndActiveTrue(99L, 10L)).thenReturn(false);

        SendMessageRequest req = new SendMessageRequest();
        req.setRecipientUserId(99L);
        req.setContent("Hello unassigned doctor!");

        assertThrows(ForbiddenException.class, () -> service.sendMessage(10L, req));
        verify(chatMessageRepo, never()).save(any());
    }

    @Test
    void bookAppointment_WithAssignedDietitian_Success() {
        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));
        when(userRepo.findById(30L)).thenReturn(Optional.of(dietitianUser));
        when(dietitianPatientRepo.existsByDietitianUserIdAndPatientUserIdAndActiveTrue(30L, 10L)).thenReturn(true);

        LocalDateTime apptTime = LocalDateTime.now().plusDays(3);
        BookAppointmentRequest req = new BookAppointmentRequest();
        req.setClinicianUserId(30L);
        req.setAppointmentDate(apptTime);
        req.setAppointmentType("TELECONSULTATION");
        req.setReason("Reviewing 2-week glycemic response");

        Appointment savedAppt = Appointment.builder()
                .patientUserId(10L)
                .clinicianUserId(30L)
                .clinicianRole(Role.DIETITIAN)
                .appointmentDate(apptTime)
                .appointmentType("TELECONSULTATION")
                .status("UPCOMING")
                .meetingLink("https://meet.nutrisphere.com/teleconsult/abc12345")
                .reason("Reviewing 2-week glycemic response")
                .build();
        savedAppt.setId(501L);
        savedAppt.setCreatedAt(LocalDateTime.now());

        when(appointmentRepo.save(any(Appointment.class))).thenReturn(savedAppt);

        AppointmentDto res = service.bookAppointment(10L, req);

        assertNotNull(res);
        assertEquals(501L, res.getId());
        assertEquals("UPCOMING", res.getStatus());
        assertNotNull(res.getMeetingLink());
        verify(notificationService).send(eq(30L), any(), anyString(), anyString(), eq("APPOINTMENT"), eq(501L));
    }

    @Test
    void createInstruction_ByAssignedDoctor_Success() {
        when(userRepo.findById(20L)).thenReturn(Optional.of(doctorUser));
        when(doctorPatientRepo.existsByDoctorUserIdAndPatientUserIdAndActiveTrue(20L, 10L)).thenReturn(true);

        CreateInstructionRequest req = new CreateInstructionRequest();
        req.setPatientUserId(10L);
        req.setTitle("Monitor Morning Fasting Glucose");
        req.setCategory("MEDICATION_GUIDELINE");
        req.setInstructionDetails("Check glucose before breakfast and report if above 130 mg/dL.");
        req.setPriority("HIGH");

        ClinicalInstruction saved = ClinicalInstruction.builder()
                .patientUserId(10L)
                .authorUserId(20L)
                .authorRole(Role.DOCTOR)
                .title(req.getTitle())
                .category(req.getCategory())
                .instructionDetails(req.getInstructionDetails())
                .priority(req.getPriority())
                .build();
        saved.setId(801L);
        saved.setCreatedAt(LocalDateTime.now());

        when(instructionRepo.save(any(ClinicalInstruction.class))).thenReturn(saved);

        ClinicalInstructionDto res = service.createInstruction(20L, req);

        assertNotNull(res);
        assertEquals(801L, res.getId());
        assertEquals("Dr. Priya Nair", res.getAuthorName());
        assertEquals("HIGH", res.getPriority());
        verify(notificationService).send(eq(10L), any(), anyString(), anyString(), eq("CLINICAL_INSTRUCTION"), eq(801L));
    }

    @Test
    void getClinicianInbox_ReturnsAssignedPatientsSortedByUnreadAndRecency() {
        User secondPatient = User.builder()
                .firstName("Meera")
                .lastName("Patel")
                .email("meera@patient.com")
                .role(Role.PATIENT)
                .build();
        secondPatient.setId(11L);

        when(userRepo.findById(20L)).thenReturn(Optional.of(doctorUser));
        when(userRepo.findById(10L)).thenReturn(Optional.of(patientUser));
        when(userRepo.findById(11L)).thenReturn(Optional.of(secondPatient));

        when(doctorPatientRepo.findByDoctorUserIdAndActiveTrue(20L)).thenReturn(List.of(
                DoctorPatient.builder().doctorUserId(20L).patientUserId(10L).active(true).build(),
                DoctorPatient.builder().doctorUserId(20L).patientUserId(11L).active(true).build()
        ));

        ChatMessage unreadFromSecond = ChatMessage.builder()
                .patientUserId(11L)
                .clinicianUserId(20L)
                .senderUserId(11L)
                .recipientUserId(20L)
                .clinicianRole(Role.DOCTOR)
                .content("Doctor, my potassium report came back 5.4 mmol/L.")
                .read(false)
                .build();
        unreadFromSecond.setCreatedAt(LocalDateTime.now().minusMinutes(5));

        ChatMessage readFromFirst = ChatMessage.builder()
                .patientUserId(10L)
                .clinicianUserId(20L)
                .senderUserId(20L)
                .recipientUserId(10L)
                .clinicianRole(Role.DOCTOR)
                .content("Continue the low-sodium diet.")
                .read(true)
                .build();
        readFromFirst.setCreatedAt(LocalDateTime.now().minusHours(2));

        when(chatMessageRepo.findByClinicianUserIdOrderByCreatedAtDesc(20L))
                .thenReturn(List.of(unreadFromSecond, readFromFirst));

        List<ClinicianInboxConversationDto> inbox = service.getClinicianInbox(20L);

        assertEquals(2, inbox.size());
        assertEquals(11L, inbox.get(0).getPatientUserId());
        assertEquals(1L, inbox.get(0).getUnreadCount());
        assertTrue(inbox.get(0).getLastMessage().contains("potassium"));
        assertEquals(10L, inbox.get(1).getPatientUserId());
        assertEquals(0L, inbox.get(1).getUnreadCount());
    }
}

