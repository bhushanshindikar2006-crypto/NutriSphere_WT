package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DailyMealReviewHistoryRepository extends JpaRepository<DailyMealReviewHistory, Long> {

    List<DailyMealReviewHistory> findByPatientUserIdAndPlanDateOrderByCreatedAtDesc(Long patientUserId, LocalDate planDate);

    List<DailyMealReviewHistory> findByDailyMealReviewIdOrderByCreatedAtDesc(Long dailyMealReviewId);
}

