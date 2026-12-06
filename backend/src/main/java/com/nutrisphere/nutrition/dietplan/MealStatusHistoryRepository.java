package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MealStatusHistoryRepository extends JpaRepository<MealStatusHistory, Long> {
    List<MealStatusHistory> findByDietPlanMealIdOrderByChangedAtDesc(Long dietPlanMealId);
    List<MealStatusHistory> findByPatientUserIdOrderByChangedAtDesc(Long patientUserId);
    void deleteByPatientUserId(Long patientUserId);
}
