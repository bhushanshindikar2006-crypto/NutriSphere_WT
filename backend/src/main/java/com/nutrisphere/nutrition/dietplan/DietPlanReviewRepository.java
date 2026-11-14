package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface DietPlanReviewRepository extends JpaRepository<DietPlanReview, Long> {
    List<DietPlanReview> findByDietPlanIdOrderByCreatedAtDesc(Long dietPlanId);
    List<DietPlanReview> findByDietPlanIdAndPlanVersionOrderByCreatedAtDesc(Long dietPlanId, Integer planVersion);
    List<DietPlanReview> findByPatientUserIdOrderByCreatedAtDesc(Long patientUserId);
    Optional<DietPlanReview> findFirstByDietPlanIdAndReviewerRoleOrderByCreatedAtDesc(Long dietPlanId, String reviewerRole);
}

