package com.nutrisphere.clinical.assessment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientHealthAssessmentRepository extends JpaRepository<PatientHealthAssessment, Long> {
    Optional<PatientHealthAssessment> findFirstByPatientUserIdOrderByCreatedAtDesc(Long patientUserId);
    List<PatientHealthAssessment> findByPatientUserIdOrderByCreatedAtDesc(Long patientUserId);
}
