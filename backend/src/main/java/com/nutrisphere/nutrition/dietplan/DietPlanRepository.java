package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface DietPlanRepository extends JpaRepository<DietPlan, Long> {
    List<DietPlan> findByPatientUserIdOrderByCreatedAtDesc(Long patientUserId);
    List<DietPlan> findByPatientUserIdOrderByVersionDesc(Long patientUserId);
    Optional<DietPlan> findByPatientUserIdAndVersion(Long patientUserId, Integer version);
    List<DietPlan> findByDietitianUserIdOrderByCreatedAtDesc(Long dietitianUserId);
    List<DietPlan> findByDoctorUserIdOrderByCreatedAtDesc(Long doctorUserId);
    Optional<DietPlan> findByPatientUserIdAndStatus(Long patientUserId, DietPlanStatus status);
    List<DietPlan> findByPatientUserIdAndStatusOrderByCreatedAtDesc(Long patientUserId, DietPlanStatus status);
    Optional<DietPlan> findFirstByPatientUserIdAndStatusOrderByCreatedAtDesc(Long patientUserId, DietPlanStatus status);
    List<DietPlan> findByDietitianUserIdAndStatus(Long dietitianUserId, DietPlanStatus status);
    List<DietPlan> findByDoctorUserIdAndStatus(Long doctorUserId, DietPlanStatus status);
    List<DietPlan> findByPatientUserIdAndStatusIn(Long patientUserId, List<DietPlanStatus> statuses);
    List<DietPlan> findByPatientUserIdAndStatusInOrderByCreatedAtDesc(Long patientUserId, List<DietPlanStatus> statuses);
    List<DietPlan> findByPatientUserIdInAndStatusInOrderByCreatedAtDesc(List<Long> patientUserIds, List<DietPlanStatus> statuses);
}
