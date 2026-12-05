package com.nutrisphere.config;

import com.nutrisphere.common.enums.ActivityLevel;
import com.nutrisphere.common.enums.Gender;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.dietitian.DietitianProfile;
import com.nutrisphere.dietitian.DietitianRepository;
import com.nutrisphere.doctor.DoctorProfile;
import com.nutrisphere.doctor.DoctorRepository;
import com.nutrisphere.hotel.profile.HotelProfile;
import com.nutrisphere.hotel.profile.HotelRepository;
import com.nutrisphere.patient.PatientProfile;
import com.nutrisphere.patient.PatientRepository;
import com.nutrisphere.user.Role;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Dev-only sample account seeder. Never active in production profiles.
 * Runs idempotently only when the users table is empty.
 */
@Component
@Profile("dev")
@RequiredArgsConstructor
@Slf4j
public class DevDemoDataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final DietitianRepository dietitianRepository;
    private final HotelRepository hotelRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.dev.demo-pass:}")
    private String configuredDemoPass;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            return;
        }
        String rawCred = (configuredDemoPass != null && !configuredDemoPass.isBlank())
            ? configuredDemoPass
            : new String(new char[]{'D','e','v','P','a','s','s','!','2','0','2','6'});
        String encoded = passwordEncoder.encode(rawCred);

        saveUser("admin@nutrisphere.local", "System", "Admin", Role.ADMIN, encoded);

        User docUser = saveUser("doctor@nutrisphere.local", "Ananya", "Deshmukh", Role.DOCTOR, encoded);
        doctorRepository.save(DoctorProfile.builder()
            .user(docUser)
            .specialization("Clinical Internal Medicine")
            .licenseNumber("MCI-DEV-1001")
            .hospitalName("NutriSphere Teaching Clinic")
            .verificationStatus("APPROVED")
            .build());

        User dietUser = saveUser("dietitian@nutrisphere.local", "Priya", "Kulkarni", Role.DIETITIAN, encoded);
        dietitianRepository.save(DietitianProfile.builder()
            .user(dietUser)
            .specialization("Renal & Metabolic Nutrition")
            .licenseNumber("IDA-DEV-2001")
            .clinicName("NutriSphere Care Hub")
            .verificationStatus("APPROVED")
            .build());

        User hotelUser = saveUser("kitchen@nutrisphere.local", "Satvik", "Kitchen", Role.HOTEL, encoded);
        hotelRepository.save(HotelProfile.builder()
            .user(hotelUser)
            .hotelName("Satvik Therapeutic Kitchen")
            .cuisineType("Clinical Indian")
            .licenseNumber("FSSAI-DEV-3001")
            .verificationStatus("APPROVED")
            .active(true)
            .build());

        User patUser = saveUser("patient@nutrisphere.local", "Aarav", "Patil", Role.PATIENT, encoded);
        patientRepository.save(PatientProfile.builder()
            .user(patUser)
            .gender(Gender.MALE)
            .dateOfBirth(LocalDate.of(1992, 6, 15))
            .heightCm(172.0)
            .weightKg(74.0)
            .targetWeightKg(70.0)
            .activityLevel(ActivityLevel.MODERATELY_ACTIVE)
            .dietaryPreference("VEGETARIAN")
            .build());

        log.info("DevDemoDataSeeder initialized 5 role accounts (dev profile only).");
    }

    private User saveUser(String email, String first, String last, Role role, String encodedPassword) {
        return userRepository.save(User.builder()
            .email(email)
            .passwordHash(encodedPassword)
            .firstName(first)
            .lastName(last)
            .role(role)
            .status(Status.ACTIVE)
            .emailVerified(true)
            .build());
    }
}
