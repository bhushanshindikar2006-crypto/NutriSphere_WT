package com.nutrisphere.doctor;

import com.nutrisphere.assignment.DoctorPatientRepository;
import com.nutrisphere.doctor.dto.*;
import com.nutrisphere.exception.*;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DoctorService {
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final DoctorMapper doctorMapper;
    private final DoctorPatientRepository doctorPatientRepository;
    private final com.nutrisphere.medical.consultation.ConsultationRepository consultationRepository;
    private final com.nutrisphere.notification.NotificationRepository notificationRepository;

    public DoctorProfileResponse getProfile(Long userId) {
        DoctorProfile p = doctorRepository.findByUserId(userId)
            .orElseGet(() -> {
                var user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User", userId));
                return DoctorProfile.builder().user(user).build();
            });
        return doctorMapper.toResponse(p);
    }

    @Transactional
    public DoctorProfileResponse updateProfile(Long userId, DoctorProfileRequest req) {
        var user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        if (req.getFirstName() != null && !req.getFirstName().isBlank()) user.setFirstName(req.getFirstName().trim());
        if (req.getLastName() != null && !req.getLastName().isBlank()) user.setLastName(req.getLastName().trim());
        if (req.getPhoneNumber() != null) user.setPhoneNumber(req.getPhoneNumber().trim());
        userRepository.save(user);
        DoctorProfile p = doctorRepository.findByUserId(userId).orElse(new DoctorProfile());
        p.setUser(user);
        if (req.getSpecialization() != null) p.setSpecialization(req.getSpecialization());
        if (req.getLicenseNumber() != null) p.setLicenseNumber(req.getLicenseNumber());
        if (req.getHospitalName() != null) p.setHospitalName(req.getHospitalName());
        if (req.getHospitalAddress() != null) p.setHospitalAddress(req.getHospitalAddress());
        if (req.getYearsExperience() != null) p.setYearsExperience(req.getYearsExperience());
        if (req.getBio() != null) p.setBio(req.getBio());
        if (req.getConsultationFee() != null) p.setConsultationFee(req.getConsultationFee());
        return doctorMapper.toResponse(doctorRepository.save(p));
    }

    public java.util.List<DoctorProfileResponse> getDoctorDirectory() {
        return doctorRepository.findAll().stream()
            .filter(p -> p.getUser() != null && p.getUser().getStatus() == com.nutrisphere.common.enums.Status.ACTIVE)
            .map(doctorMapper::toResponse)
            .toList();
    }

    public DoctorProfileResponse getDoctorById(Long doctorUserId) {
        DoctorProfile p = doctorRepository.findByUserId(doctorUserId)
            .filter(d -> d.getUser() == null || d.getUser().getStatus() == com.nutrisphere.common.enums.Status.ACTIVE)
            .orElseThrow(() -> new ResourceNotFoundException("Doctor", doctorUserId));
        return doctorMapper.toResponse(p);
    }

    public DoctorDashboardResponse getDashboard(Long userId) {
        DoctorProfile profile = doctorRepository.findByUserId(userId).orElse(null);
        DoctorDashboardResponse r = new DoctorDashboardResponse();
        r.setDoctorId(userId);
        r.setDoctorName(profile != null && profile.getUser() != null ? profile.getUser().getFullName() : "Medical Doctor");
        r.setTotalPatients((int) doctorPatientRepository.countByDoctorUserIdAndActiveTrue(userId));

        var consultations = consultationRepository.findByDoctorUserIdOrderByConsultationDateDesc(userId);
        java.time.LocalDate today = java.time.LocalDate.now();
        long todayCount = consultations.stream()
            .filter(c -> c.getConsultationDate() != null && today.equals(c.getConsultationDate().toLocalDate()))
            .count();

        r.setConsultationsToday((int) todayCount);
        r.setPendingReports((int) consultations.stream().filter(c -> !"COMPLETED".equalsIgnoreCase(c.getStatus())).count());
        r.setUnreadNotifications((int) notificationRepository.countByUserIdAndReadFalse(userId));
        return r;
    }
}
