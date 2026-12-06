package com.nutrisphere.nutrition.food;

import com.nutrisphere.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "food_items")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FoodItem extends BaseEntity {
    @Column(name = "name", nullable = false)
    private String name;
    @Column(name = "brand")
    private String brand;
    @Column(name = "category")
    private String category;
    @Column(name = "serving_size_g")
    private Double servingSizeG;
    @Column(name = "serving_description")
    private String servingDescription;
    @Column(name = "calories_per_100g")
    private Double caloriesPer100g;
    @Column(name = "protein_g")
    private Double proteinG;
    @Column(name = "carbs_g")
    private Double carbsG;
    @Column(name = "fat_g")
    private Double fatG;
    @Column(name = "fiber_g")
    private Double fiberG;
    @Column(name = "sugar_g")
    private Double sugarG;
    @Column(name = "sodium_mg")
    private Double sodiumMg;
    @Column(name = "iron_mg")
    private Double ironMg;
    @Column(name = "calcium_mg")
    private Double calciumMg;
    @Column(name = "vitamin_b12_mcg")
    private Double vitaminB12Mcg;
    @Column(name = "vitamin_d_mcg")
    private Double vitaminDMcg;
    @Column(name = "zinc_mg")
    private Double zincMg;
    @Column(name = "source")
    @Builder.Default
    private String source = "IFCT_2017";
    @Column(name = "source_version")
    @Builder.Default
    private String sourceVersion = "IFCT-2017-v1";
    @Column(name = "external_id")
    private String externalId;
    @Column(name = "image_url")
    private String imageUrl;
    @Column(name = "is_active")
    @Builder.Default
    private boolean active = true;
}
