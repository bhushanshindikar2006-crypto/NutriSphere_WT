package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DailyMealReviewRepository extends JpaRepository<DailyMealReview, Long> {

    Optional<DailyMealReview> findByPatientUserIdAndPlanDate(Long patientUserId, LocalDate planDate);

    Optional<DailyMealReview> findByPatientUserIdAndDietPlanIdAndPlanDate(Long patientUserId, Long dietPlanId, LocalDate planDate);

    List<DailyMealReview> findByPatientUserIdOrderByPlanDateDesc(Long patientUserId);

    List<DailyMealReview> findByPatientUserIdAndPlanDateBetween(Long patientUserId, LocalDate startDate, LocalDate endDate);

    List<DailyMealReview> findByPatientUserIdAndDietPlanIdAndPlanDateBetween(Long patientUserId, Long dietPlanId, LocalDate startDate, LocalDate endDate);

    List<DailyMealReview> findByDietPlanId(Long dietPlanId);
}

