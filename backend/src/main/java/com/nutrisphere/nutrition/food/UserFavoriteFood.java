package com.nutrisphere.nutrition.food;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.*;

@Entity
@Table(name = "user_favorite_foods")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserFavoriteFood extends BaseEntity {
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "food_item_id", nullable = false)
    private Long foodItemId;
}
