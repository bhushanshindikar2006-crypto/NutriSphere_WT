package com.nutrisphere.careteam;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientUserIdOrderByAppointmentDateDesc(Long patientUserId);

    List<Appointment> findByClinicianUserIdOrderByAppointmentDateDesc(Long clinicianUserId);

    List<Appointment> findByPatientUserIdAndStatusOrderByAppointmentDateAsc(Long patientUserId, String status);

    long countByPatientUserIdAndStatus(Long patientUserId, String status);

    List<Appointment> findByClinicianUserIdAndAppointmentDateBetweenAndStatusNot(
        Long clinicianUserId,
        java.time.LocalDateTime start,
        java.time.LocalDateTime end,
        String excludedStatus
    );
}

