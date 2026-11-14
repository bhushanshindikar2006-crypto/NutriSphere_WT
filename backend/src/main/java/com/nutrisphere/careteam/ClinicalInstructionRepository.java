package com.nutrisphere.careteam;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClinicalInstructionRepository extends JpaRepository<ClinicalInstruction, Long> {

    List<ClinicalInstruction> findByPatientUserIdOrderByCreatedAtDesc(Long patientUserId);

    List<ClinicalInstruction> findByAuthorUserIdOrderByCreatedAtDesc(Long authorUserId);

    long countByPatientUserId(Long patientUserId);
}

