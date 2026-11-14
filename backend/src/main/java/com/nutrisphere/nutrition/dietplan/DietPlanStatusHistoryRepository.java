package com.nutrisphere.nutrition.dietplan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DietPlanStatusHistoryRepository extends JpaRepository<DietPlanStatusHistory, Long> {
    List<DietPlanStatusHistory> findByDietPlanIdOrderByCreatedAtAsc(Long dietPlanId);
}

