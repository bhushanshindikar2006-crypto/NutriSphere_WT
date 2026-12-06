package com.nutrisphere.admin;

import com.nutrisphere.admin.dto.PendingVerificationDto;
import com.nutrisphere.audit.AuditService;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.dietitian.DietitianProfile;
import com.nutrisphere.dietitian.DietitianRepository;
import com.nutrisphere.doctor.DoctorProfile;
import com.nutrisphere.doctor.DoctorRepository;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.hotel.profile.HotelProfile;
import com.nutrisphere.hotel.profile.HotelRepository;
import com.nutrisphere.notification.NotificationService;
import com.nutrisphere.notification.NotificationType;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final DietitianRepository dietitianRepository;
    private final HotelRepository hotelRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<PendingVerificationDto> getPendingVerifications() {
        List<PendingVerificationDto> result = new ArrayList<>();

        // Fetch users who are in PENDING status via indexed query
        List<User> pendingUsers = userRepository.findByStatus(Status.PENDING);

        for (User u : pendingUsers) {
            PendingVerificationDto.PendingVerificationDtoBuilder builder = PendingVerificationDto.builder()
                .userId(u.getId())
                .email(u.getEmail())
                .fullName(u.getFullName())
                .phoneNumber(u.getPhoneNumber())
                .role(u.getRole())
                .status(u.getStatus().name())
                .registeredAt(u.getCreatedAt());

            if (u.getRole() == Role.DOCTOR) {
                doctorRepository.findByUserId(u.getId()).ifPresent(doc -> {
                    builder.licenseNumber(doc.getLicenseNumber())
                        .degree(doc.getDegree())
                        .specialization(doc.getSpecialization())
                        .achievements(doc.getAchievements())
                        .organizationName(doc.getHospitalName())
                        .organizationAddress(doc.getHospitalAddress())
                        .licenseDocumentUrl(doc.getLicenseDocumentUrl())
                        .yearsExperience(doc.getYearsExperience())
                        .consultationFee(doc.getConsultationFee())
                        .verificationStatus(doc.getVerificationStatus());
                });
            } else if (u.getRole() == Role.DIETITIAN) {
                dietitianRepository.findByUserId(u.getId()).ifPresent(diet -> {
                    builder.licenseNumber(diet.getLicenseNumber())
                        .degree(diet.getDegree())
                        .specialization(diet.getSpecialization())
                        .achievements(diet.getAchievements())
                        .organizationName(diet.getClinicName())
                        .organizationAddress(diet.getClinicAddress())
                        .licenseDocumentUrl(diet.getLicenseDocumentUrl())
                        .yearsExperience(diet.getYearsExperience())
                        .consultationFee(diet.getConsultationFee())
                        .verificationStatus(diet.getVerificationStatus());
                });
            } else if (u.getRole() == Role.HOTEL) {
                hotelRepository.findByUserId(u.getId()).ifPresent(hotel -> {
                    builder.licenseNumber(hotel.getLicenseNumber())
                        .specialization(hotel.getCuisineType())
                        .organizationName(hotel.getHotelName())
                        .organizationAddress(hotel.getHotelAddress())
                        .licenseDocumentUrl(hotel.getLicenseDocumentUrl())
                        .verificationStatus(hotel.getVerificationStatus());
                });
            }

            result.add(builder.build());
        }

        return result;
    }

    @Transactional
    public void approveVerification(Long userId, Long adminUserId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        user.setStatus(Status.ACTIVE);
        user.setEmailVerified(true);
        userRepository.save(user);

        if (user.getRole() == Role.DOCTOR) {
            doctorRepository.findByUserId(userId).ifPresent(doc -> {
                doc.setVerificationStatus("APPROVED");
                doctorRepository.save(doc);
            });
        } else if (user.getRole() == Role.DIETITIAN) {
            dietitianRepository.findByUserId(userId).ifPresent(diet -> {
                diet.setVerificationStatus("APPROVED");
                dietitianRepository.save(diet);
            });
        } else if (user.getRole() == Role.HOTEL) {
            hotelRepository.findByUserId(userId).ifPresent(hotel -> {
                hotel.setVerificationStatus("APPROVED");
                hotel.setActive(true);
                hotelRepository.save(hotel);
            });
        }

        auditService.log(adminUserId, "APPROVE_LICENSE", user.getRole().name(), userId,
            "Admin approved credentials and activated user: " + user.getEmail());

        try {
            notificationService.createNotification(
                user.getId(),
                "GENERAL",
                "License Verified & Approved",
                "Congratulations! Your professional credentials and license have been verified and approved by the Clinical Administrator. You now have full platform access.",
                user.getId()
            );
        } catch (Exception e) {
            log.warn("Failed to send approval notification: {}", e.getMessage());
        }
    }

    @Transactional
    public void rejectVerification(Long userId, String reason, Long adminUserId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        user.setStatus(Status.SUSPENDED);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);

        if (user.getRole() == Role.DOCTOR) {
            doctorRepository.findByUserId(userId).ifPresent(doc -> {
                doc.setVerificationStatus("REJECTED");
                doctorRepository.save(doc);
            });
        } else if (user.getRole() == Role.DIETITIAN) {
            dietitianRepository.findByUserId(userId).ifPresent(diet -> {
                diet.setVerificationStatus("REJECTED");
                dietitianRepository.save(diet);
            });
        } else if (user.getRole() == Role.HOTEL) {
            hotelRepository.findByUserId(userId).ifPresent(hotel -> {
                hotel.setVerificationStatus("REJECTED");
                hotel.setActive(false);
                hotelRepository.save(hotel);
            });
        }

        auditService.log(adminUserId, "REJECT_LICENSE", user.getRole().name(), userId,
            "Admin rejected application for user: " + user.getEmail() + ". Reason: " + reason);

        try {
            notificationService.send(user.getId(), NotificationType.GENERAL,
                "Credential Application Declined",
                "Your verification application was declined: " + (reason != null && !reason.isBlank() ? reason : "Credentials could not be verified."),
                "VERIFICATION", user.getId());
        } catch (Exception e) {
            log.warn("Failed to send rejection notification: {}", e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSystemStats() {
        long totalUsers = userRepository.count();
        long pending = userRepository.countByStatus(Status.PENDING);
        long doctors = userRepository.countByRoleAndStatus(Role.DOCTOR, Status.ACTIVE);
        long dietitians = userRepository.countByRoleAndStatus(Role.DIETITIAN, Status.ACTIVE);
        long patients = userRepository.countByRoleAndStatus(Role.PATIENT, Status.ACTIVE);
        long hotels = userRepository.countByRoleAndStatus(Role.HOTEL, Status.ACTIVE);

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", totalUsers);
        stats.put("pendingVerifications", pending);
        stats.put("activeDoctors", doctors);
        stats.put("activeDietitians", dietitians);
        stats.put("activePatients", patients);
        stats.put("activeKitchens", hotels);
        return stats;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAllUsers() {
        List<User> all = userRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (User u : all) {
            result.add(toUserSummaryMap(u));
        }
        return result;
    }

    @Transactional
    public Map<String, Object> updateUserStatus(Long userId, String statusStr, Long adminUserId) {
        if (statusStr == null || statusStr.isBlank()) {
            throw new com.nutrisphere.exception.BadRequestException("Status is required");
        }
        if (userId.equals(adminUserId)) {
            throw new com.nutrisphere.exception.BadRequestException("Admins cannot change their own account status");
        }
        Status newStatus;
        try {
            newStatus = Status.valueOf(statusStr.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new com.nutrisphere.exception.BadRequestException("Invalid user status: " + statusStr);
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        if (user.isAnonymized()) {
            throw new com.nutrisphere.exception.BadRequestException("Cannot reactivate an anonymized account");
        }
        user.setStatus(newStatus);
        if (newStatus == Status.SUSPENDED) {
            user.setRefreshToken(null);
            user.setTokenVersion(user.getTokenVersion() + 1);
            if (user.getRole() == Role.HOTEL) {
                hotelRepository.findByUserId(userId).ifPresent(h -> { h.setActive(false); hotelRepository.save(h); });
            }
        } else if (newStatus == Status.ACTIVE && user.getRole() == Role.HOTEL) {
            hotelRepository.findByUserId(userId).ifPresent(h -> {
                if ("APPROVED".equalsIgnoreCase(h.getVerificationStatus())) {
                    h.setActive(true);
                    hotelRepository.save(h);
                }
            });
        }
        userRepository.save(user);
        auditService.log(adminUserId, "UPDATE_USER_STATUS", "USER", userId,
            "Changed account status to " + newStatus.name() + " for " + user.getEmail());
        return toUserSummaryMap(user);
    }

    @Transactional
    public Map<String, Object> updateUserRole(Long userId, String roleStr, Long adminUserId) {
        if (roleStr == null || roleStr.isBlank()) {
            throw new com.nutrisphere.exception.BadRequestException("Role is required");
        }
        if (userId.equals(adminUserId)) {
            throw new com.nutrisphere.exception.BadRequestException("Admins cannot change their own role");
        }
        Role newRole;
        try {
            newRole = Role.valueOf(roleStr.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new com.nutrisphere.exception.BadRequestException("Invalid role: " + roleStr);
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        Role oldRole = user.getRole();
        user.setRole(newRole);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        auditService.log(adminUserId, "UPDATE_USER_ROLE", "USER", userId,
            "Changed role from " + oldRole + " to " + newRole + " for " + user.getEmail());
        return toUserSummaryMap(user);
    }

    private Map<String, Object> toUserSummaryMap(User u) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", u.getId());
        map.put("email", u.getEmail());
        map.put("fullName", u.getFullName());
        map.put("role", u.getRole().name());
        map.put("status", u.getStatus().name());
        map.put("emailVerified", u.isEmailVerified());
        map.put("createdAt", u.getCreatedAt());
        return map;
    }
}
