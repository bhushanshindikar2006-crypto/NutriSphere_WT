package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface DietPlanMealRepository extends JpaRepository<DietPlanMeal, Long> {
    List<DietPlanMeal> findByDietPlanIdOrderBySortOrder(Long planId);
    List<DietPlanMeal> findByDietPlanIdOrderByPlanDateAscSortOrderAsc(Long planId);
    List<DietPlanMeal> findByDietPlanIdAndPlanDateOrderBySortOrder(Long planId, LocalDate planDate);
    List<DietPlanMeal> findByDietPlanIdAndPlanDateBetweenOrderByPlanDateAscSortOrderAsc(Long planId, LocalDate startDate, LocalDate endDate);
    void deleteByDietPlanIdAndPlanDate(Long planId, LocalDate planDate);
}
