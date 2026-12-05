package com.nutrisphere.hotel.menu.dto;
import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.Positive;
import lombok.Data;
@Data
public class MealUpdateRequest {
    private String name;
    private String description;
    @Positive(message = "Price must be greater than zero")
    private Double price;
    @JsonAlias("isAvailable")
    private boolean available = true;
    private Long categoryId;
    private String category;
    private Double calories;
    private Double proteinG;
    private Double carbsG;
    private Double fatG;
    private String allergens;
    private Boolean vegetarian;
    private Boolean vegan;
    private Integer preparationTimeMin;
    private String imageUrl;
}
