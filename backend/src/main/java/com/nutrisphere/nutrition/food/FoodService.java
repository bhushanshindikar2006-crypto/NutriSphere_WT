package com.nutrisphere.nutrition.food;

import com.nutrisphere.exception.BadRequestException;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.nutrition.food.dto.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class FoodService {
    private final FoodRepository foodRepository;

    @Autowired(required = false)
    private UserFavoriteFoodRepository favoriteFoodRepo;

    public Page<FoodResponse> search(String query, String category, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("name"));
        Page<FoodItem> items;
        if (query != null && !query.isBlank()) {
            items = foodRepository.searchActive(query, pageable);
        } else if (category != null && !category.isBlank()) {
            items = foodRepository.findByActiveTrueAndCategory(category, pageable);
        } else {
            items = foodRepository.findByActiveTrue(pageable);
        }
        return items.map(this::toResponse);
    }

    public FoodResponse getById(Long id) {
        return toResponse(foodRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Food item", id)));
    }

    /**
     * Substitutes from the food database: same category, ranked by how close their
     * per-100g calories are to the original, preferring more protein/fiber.
     */
    public List<Map<String, Object>> findAlternatives(Long id, int limit) {
        FoodItem base = foodRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Food item", id));
        if (base.getCategory() == null) return List.of();
        double baseCal = nz(base.getCaloriesPer100g());
        return foodRepository.findByActiveTrueAndCategory(base.getCategory(), PageRequest.of(0, 200)).getContent().stream()
            .filter(f -> !f.getId().equals(base.getId()) && f.getCaloriesPer100g() != null)
            .sorted(Comparator.comparingDouble((FoodItem f) -> Math.abs(nz(f.getCaloriesPer100g()) - baseCal))
                .thenComparing(f -> -(nz(f.getProteinG()) + nz(f.getFiberG()))))
            .limit(limit)
            .map(f -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", f.getId());
                m.put("name", f.getName());
                m.put("category", f.getCategory());
                m.put("calories", f.getCaloriesPer100g());
                m.put("proteinG", f.getProteinG());
                m.put("carbsG", f.getCarbsG());
                m.put("fatG", f.getFatG());
                m.put("fiberG", f.getFiberG());
                m.put("ironMg", f.getIronMg());
                m.put("calciumMg", f.getCalciumMg());
                m.put("reason", describeDifference(base, f));
                return m;
            })
            .toList();
    }

    private static double nz(Double v) { return v != null ? v : 0.0; }

    private static String describeDifference(FoodItem base, FoodItem alt) {
        List<String> parts = new ArrayList<>();
        parts.add("Same category (" + base.getCategory() + ")");
        double dCal = nz(alt.getCaloriesPer100g()) - nz(base.getCaloriesPer100g());
        parts.add(Math.abs(dCal) < 1 ? "similar calories" : String.format("%+.0f kcal", dCal));
        double dP = nz(alt.getProteinG()) - nz(base.getProteinG());
        if (Math.abs(dP) >= 0.5) parts.add(String.format("%+.1f g protein", dP));
        double dF = nz(alt.getFiberG()) - nz(base.getFiberG());
        if (Math.abs(dF) >= 0.5) parts.add(String.format("%+.1f g fiber", dF));
        return String.join(", ", parts) + " per 100 g vs " + base.getName() + ".";
    }

    @Transactional
    public FoodResponse create(FoodRequest req) {
        FoodItem item = FoodItem.builder()
            .name(req.getName()).brand(req.getBrand()).category(req.getCategory())
            .servingSizeG(req.getServingSizeG()).servingDescription(req.getServingDescription())
            .caloriesPer100g(req.getCaloriesPer100g()).proteinG(req.getProteinG())
            .carbsG(req.getCarbsG()).fatG(req.getFatG()).fiberG(req.getFiberG())
            .sugarG(req.getSugarG()).sodiumMg(req.getSodiumMg())
            .ironMg(req.getIronMg()).calciumMg(req.getCalciumMg())
            .vitaminB12Mcg(req.getVitaminB12Mcg()).vitaminDMcg(req.getVitaminDMcg())
            .zincMg(req.getZincMg())
            .source(req.getSource() != null && !req.getSource().isBlank() ? req.getSource() : "IFCT_2017")
            .sourceVersion(req.getSourceVersion() != null && !req.getSourceVersion().isBlank() ? req.getSourceVersion() : "IFCT-2017-v1")
            .build();
        return toResponse(foodRepository.save(item));
    }

    @Transactional
    public FoodResponse update(Long id, FoodRequest req) {
        FoodItem item = foodRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Food item", id));
        if (req.getName() != null && !req.getName().isBlank()) item.setName(req.getName());
        if (req.getBrand() != null) item.setBrand(req.getBrand());
        if (req.getCategory() != null) item.setCategory(req.getCategory());
        if (req.getServingSizeG() != null) item.setServingSizeG(req.getServingSizeG());
        if (req.getServingDescription() != null) item.setServingDescription(req.getServingDescription());
        if (req.getCaloriesPer100g() != null) item.setCaloriesPer100g(req.getCaloriesPer100g());
        if (req.getProteinG() != null) item.setProteinG(req.getProteinG());
        if (req.getCarbsG() != null) item.setCarbsG(req.getCarbsG());
        if (req.getFatG() != null) item.setFatG(req.getFatG());
        if (req.getFiberG() != null) item.setFiberG(req.getFiberG());
        if (req.getSugarG() != null) item.setSugarG(req.getSugarG());
        if (req.getSodiumMg() != null) item.setSodiumMg(req.getSodiumMg());
        if (req.getIronMg() != null) item.setIronMg(req.getIronMg());
        if (req.getCalciumMg() != null) item.setCalciumMg(req.getCalciumMg());
        if (req.getVitaminB12Mcg() != null) item.setVitaminB12Mcg(req.getVitaminB12Mcg());
        if (req.getVitaminDMcg() != null) item.setVitaminDMcg(req.getVitaminDMcg());
        if (req.getZincMg() != null) item.setZincMg(req.getZincMg());
        if (req.getSource() != null && !req.getSource().isBlank()) item.setSource(req.getSource());
        if (req.getSourceVersion() != null && !req.getSourceVersion().isBlank()) item.setSourceVersion(req.getSourceVersion());
        return toResponse(foodRepository.save(item));
    }

    @Transactional
    public void deactivate(Long id) {
        FoodItem item = foodRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Food item", id));
        item.setActive(false);
        foodRepository.save(item);
    }

    public List<FoodResponse> getFavorites(Long userId) {
        if (favoriteFoodRepo == null) return List.of();
        List<UserFavoriteFood> favs = favoriteFoodRepo.findByUserIdOrderByCreatedAtDesc(userId);
        if (favs.isEmpty()) return List.of();
        List<Long> ids = favs.stream().map(UserFavoriteFood::getFoodItemId).toList();
        Map<Long, FoodItem> byId = new HashMap<>();
        for (FoodItem fi : foodRepository.findAllById(ids)) {
            if (fi.isActive()) byId.put(fi.getId(), fi);
        }
        List<FoodResponse> result = new ArrayList<>();
        for (UserFavoriteFood fav : favs) {
            FoodItem fi = byId.get(fav.getFoodItemId());
            if (fi != null) result.add(toResponse(fi));
        }
        return result;
    }

    @Transactional
    public FoodResponse addFavorite(Long userId, Long foodId) {
        FoodItem item = foodRepository.findById(foodId)
            .orElseThrow(() -> new ResourceNotFoundException("Food item", foodId));
        if (favoriteFoodRepo != null && favoriteFoodRepo.findByUserIdAndFoodItemId(userId, foodId).isEmpty()) {
            favoriteFoodRepo.save(UserFavoriteFood.builder().userId(userId).foodItemId(foodId).build());
        }
        return toResponse(item);
    }

    @Transactional
    public void removeFavorite(Long userId, Long foodId) {
        if (favoriteFoodRepo != null) {
            favoriteFoodRepo.deleteByUserIdAndFoodItemId(userId, foodId);
        }
    }

    public FoodCalculateResponse calculateNutrition(FoodCalculateRequest req) {
        FoodItem item = null;
        if (req.getFoodItemId() != null) {
            item = foodRepository.findById(req.getFoodItemId()).orElse(null);
        }
        if (item == null && req.getFoodName() != null && !req.getFoodName().isBlank()) {
            var found = foodRepository.searchActive(req.getFoodName(), PageRequest.of(0, 1));
            if (!found.isEmpty()) {
                item = found.getContent().get(0);
            }
        }

        if (item == null) {
            throw new ResourceNotFoundException(
                "Food '" + (req.getFoodName() != null ? req.getFoodName() : req.getFoodItemId()) + "' was not found in the food database");
        }

        if (req.getQuantity() == null || Double.isNaN(req.getQuantity()) || Double.isInfinite(req.getQuantity()) || req.getQuantity() < 0) {
            throw new BadRequestException("Quantity must be zero or a positive number");
        }
        double qty = req.getQuantity();
        String unit = req.getUnit() != null && !req.getUnit().isBlank() ? req.getUnit().trim() : "g";
        String foodName = item.getName();

        double calculatedGrams;
        try {
            calculatedGrams = PortionConversionUtils.toGrams(
                foodName, qty, unit, item.getServingSizeG(), item.getServingDescription(), true);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(ex.getMessage());
        }

        double factor = calculatedGrams / 100.0;
        return FoodCalculateResponse.builder()
            .foodItemId(item.getId())
            .foodName(foodName)
            .quantity(qty)
            .unit(unit)
            .calculatedGrams(round1(calculatedGrams))
            .calories(scaleNullable(item.getCaloriesPer100g(), factor))
            .proteinG(scaleNullable(item.getProteinG(), factor))
            .carbsG(scaleNullable(item.getCarbsG(), factor))
            .fatG(scaleNullable(item.getFatG(), factor))
            .fiberG(scaleNullable(item.getFiberG(), factor))
            .sugarG(scaleNullable(item.getSugarG(), factor))
            .sodiumMg(scaleNullable(item.getSodiumMg(), factor))
            .ironMg(scaleNullable(item.getIronMg(), factor))
            .calciumMg(scaleNullable(item.getCalciumMg(), factor))
            .vitaminB12Mcg(scaleNullable2(item.getVitaminB12Mcg(), factor))
            .vitaminDMcg(scaleNullable2(item.getVitaminDMcg(), factor))
            .zincMg(scaleNullable(item.getZincMg(), factor))
            .servingDescription(item.getServingDescription())
            .category(item.getCategory())
            .build();
    }

    private static Double scaleNullable(Double per100g, double factor) {
        return per100g != null ? round1(per100g * factor) : null;
    }

    private static Double scaleNullable2(Double per100g, double factor) {
        return per100g != null ? Math.round((per100g * factor) * 100.0) / 100.0 : null;
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    public FoodResponse toResponse(FoodItem f) {
        FoodResponse r = new FoodResponse();
        r.setId(f.getId()); r.setName(f.getName()); r.setBrand(f.getBrand());
        r.setCategory(f.getCategory()); r.setServingSizeG(f.getServingSizeG());
        r.setServingDescription(f.getServingDescription()); r.setCaloriesPer100g(f.getCaloriesPer100g());
        r.setProteinG(f.getProteinG()); r.setCarbsG(f.getCarbsG()); r.setFatG(f.getFatG());
        r.setFiberG(f.getFiberG()); r.setSugarG(f.getSugarG()); r.setSodiumMg(f.getSodiumMg());
        r.setIronMg(f.getIronMg()); r.setCalciumMg(f.getCalciumMg());
        r.setVitaminB12Mcg(f.getVitaminB12Mcg()); r.setVitaminDMcg(f.getVitaminDMcg());
        r.setZincMg(f.getZincMg());
        r.setSource(f.getSource());
        r.setSourceVersion(f.getSourceVersion() != null ? f.getSourceVersion() : "IFCT-2017-v1");
        r.setExternalId(f.getExternalId());
        r.setImageUrl(f.getImageUrl());
        return r;
    }
}
