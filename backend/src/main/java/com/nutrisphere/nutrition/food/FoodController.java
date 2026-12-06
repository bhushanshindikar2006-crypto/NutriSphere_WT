package com.nutrisphere.nutrition.food;

import com.nutrisphere.common.ApiResponse;
import com.nutrisphere.nutrition.food.dto.*;
import com.nutrisphere.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController @RequestMapping("/api/food") @RequiredArgsConstructor
public class FoodController {
    private final FoodService foodService;

    @Autowired(required = false)
    private SecurityUtils securityUtils;

    @GetMapping
    public ApiResponse<Page<FoodResponse>> search(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        return ApiResponse.success(foodService.search(query, category, safePage, safeSize));
    }

    @GetMapping("/{id}")
    public ApiResponse<FoodResponse> getById(@PathVariable Long id) {
        return ApiResponse.success(foodService.getById(id));
    }

    @GetMapping("/{id}/alternatives")
    public ApiResponse<List<java.util.Map<String, Object>>> alternatives(
            @PathVariable Long id, @RequestParam(defaultValue = "5") int limit) {
        return ApiResponse.success(foodService.findAlternatives(id, Math.min(Math.max(limit, 1), 20)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','DIETITIAN')")
    public ApiResponse<FoodResponse> create(@RequestBody FoodRequest req) {
        return ApiResponse.success(foodService.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','DIETITIAN')")
    public ApiResponse<FoodResponse> update(@PathVariable Long id, @RequestBody FoodRequest req) {
        return ApiResponse.success(foodService.update(id, req));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        foodService.deactivate(id);
        return ApiResponse.success("Food item deactivated", null);
    }

    @GetMapping("/favorites")
    public ApiResponse<List<FoodResponse>> favorites() {
        return ApiResponse.success(foodService.getFavorites(securityUtils.getCurrentUserId()));
    }

    @PostMapping("/{id}/favorite")
    public ApiResponse<FoodResponse> addFavorite(@PathVariable Long id) {
        return ApiResponse.success(foodService.addFavorite(securityUtils.getCurrentUserId(), id));
    }

    @DeleteMapping("/{id}/favorite")
    public ApiResponse<Void> removeFavorite(@PathVariable Long id) {
        foodService.removeFavorite(securityUtils.getCurrentUserId(), id);
        return ApiResponse.success("Removed from favorites", null);
    }

    @PostMapping("/calculate")
    public ApiResponse<FoodCalculateResponse> calculate(@RequestBody FoodCalculateRequest req) {
        return ApiResponse.success(foodService.calculateNutrition(req));
    }
}
