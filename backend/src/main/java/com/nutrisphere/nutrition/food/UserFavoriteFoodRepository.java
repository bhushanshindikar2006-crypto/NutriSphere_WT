package com.nutrisphere.nutrition.food;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserFavoriteFoodRepository extends JpaRepository<UserFavoriteFood, Long> {
    List<UserFavoriteFood> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<UserFavoriteFood> findByUserIdAndFoodItemId(Long userId, Long foodItemId);
    void deleteByUserIdAndFoodItemId(Long userId, Long foodItemId);
}
