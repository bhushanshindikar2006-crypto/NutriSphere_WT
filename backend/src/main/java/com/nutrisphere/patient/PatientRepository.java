package com.nutrisphere.patient;

import com.nutrisphere.common.enums.Status;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<PatientProfile, Long> {
    @EntityGraph(attributePaths = {"user"})
    Optional<PatientProfile> findByUserId(Long userId);

    @EntityGraph(attributePaths = {"user"})
    Optional<PatientProfile> findById(Long id);

    @EntityGraph(attributePaths = {"user"})
    List<PatientProfile> findByUserStatusAndUserAnonymizedFalse(Status status);

    boolean existsByUserId(Long userId);
}
