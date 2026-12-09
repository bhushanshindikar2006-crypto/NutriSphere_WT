package com.nutrisphere.hotel.menu;
import com.nutrisphere.common.enums.Status;
import com.nutrisphere.exception.ResourceNotFoundException;
import com.nutrisphere.hotel.category.CategoryRepository;
import com.nutrisphere.hotel.category.HotelCategory;
import com.nutrisphere.hotel.menu.dto.*;
import com.nutrisphere.hotel.profile.HotelProfile;
import com.nutrisphere.hotel.profile.HotelRepository;
import com.nutrisphere.nutrition.food.FoodCompositionService;
import com.nutrisphere.user.User;
import com.nutrisphere.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.util.stream.Collectors;
@Service @RequiredArgsConstructor
public class MenuService {
    private final HotelMealRepository mealRepo;
    @Autowired(required = false)
    private HotelRepository hotelRepo;
    @Autowired(required = false)
    private UserRepository userRepo;
    @Autowired(required = false)
    private CategoryRepository categoryRepo;
    @Autowired(required = false)
    private FoodCompositionService foodCompositionService;
    @Autowired(required = false)
    private com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    @Transactional
    public MealResponse addMeal(Long hotelUserId, MealRequest req) {
        Long catId = resolveCategoryId(hotelUserId, req.getCategoryId(), req.getCategory());
        String img = (req.getImageUrl() != null && !req.getImageUrl().isBlank()) ? req.getImageUrl().trim() : null;

        Double calories = req.getCalories();
        Double proteinG = req.getProteinG();
        Double carbsG = req.getCarbsG();
        Double fatG = req.getFatG();
        boolean verified = false;
        String source = calories != null ? "HOTEL_ESTIMATE" : null;

        if (foodCompositionService != null && req.getName() != null) {
            var resolved = foodCompositionService.resolveNutrients(req.getName(), 100.0);
            if (resolved != null && !resolved.isUnmatched() && resolved.getCalories() != null) {
                if (calories == null) {
                    calories = resolved.getCalories();
                    proteinG = resolved.getProteinG();
                    carbsG = resolved.getCarbsG();
                    fatG = resolved.getFatG();
                    verified = true;
                    source = "IFCT_2017";
                } else {
                    verified = Math.abs(calories - resolved.getCalories()) <= Math.max(40.0, resolved.getCalories() * 0.25);
                    source = verified ? "IFCT_2017" : "HOTEL_ESTIMATE";
                }
            }
        }

        String ingredientsJson = serializeIngredients(req.getIngredients());

        HotelMeal meal = HotelMeal.builder()
            .hotelUserId(hotelUserId)
            .categoryId(catId)
            .name(req.getName())
            .description(req.getDescription())
            .price(req.getPrice())
            .calories(calories)
            .proteinG(proteinG)
            .carbsG(carbsG)
            .fatG(fatG)
            .allergens(req.getAllergens())
            .vegetarian(req.getVegetarian())
            .vegan(req.getVegan())
            .preparationTimeMin(req.getPreparationTimeMin())
            .imageUrl(img)
            .available(req.isAvailable())
            .verifiedNutrition(verified)
            .nutritionSource(source)
            .ingredientsJson(ingredientsJson)
            .build();
        return toResponse(mealRepo.save(meal));
    }

    @Transactional(readOnly = true)
    public List<MealResponse> getMenu(Long hotelUserId) {
        List<HotelMeal> meals = mealRepo.findByHotelUserId(hotelUserId);
        Map<Long, String> catNames = loadCategoryNames(hotelUserId);
        return meals.stream().map(m -> toResponse(m, catNames)).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MealResponse> getAllMenus() {
        List<HotelMeal> availableMeals = mealRepo.findByAvailableTrue();
        if (availableMeals.isEmpty()) {
            return Collections.emptyList();
        }
        Set<Long> hotelIds = availableMeals.stream().map(HotelMeal::getHotelUserId).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, Boolean> activeHotels = new HashMap<>();
        if (hotelRepo != null) {
            hotelRepo.findAll().forEach(h -> {
                if (h.getUser() != null && hotelIds.contains(h.getUser().getId())) {
                    boolean userOk = h.getUser().getStatus() == Status.ACTIVE;
                    activeHotels.put(h.getUser().getId(), userOk && h.isActive() && "APPROVED".equalsIgnoreCase(h.getVerificationStatus()));
                }
            });
        }
        Map<Long, String> allCatNames = new HashMap<>();
        if (categoryRepo != null) {
            categoryRepo.findAll().forEach(c -> allCatNames.put(c.getId(), c.getName()));
        }
        return availableMeals.stream()
            .filter(meal -> hotelRepo == null || Boolean.TRUE.equals(activeHotels.get(meal.getHotelUserId())))
            .map(m -> toResponse(m, allCatNames))
            .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public MealResponse getById(Long id) {
        return toResponse(mealRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Meal", id)));
    }

    @Transactional
    public MealResponse updateMeal(Long id, Long hotelUserId, MealUpdateRequest req) {
        HotelMeal meal = mealRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Meal", id));
        if (!meal.getHotelUserId().equals(hotelUserId))
            throw new com.nutrisphere.exception.ForbiddenException("Not your meal");
        if (req.getName() != null) meal.setName(req.getName());
        if (req.getDescription() != null) meal.setDescription(req.getDescription());
        if (req.getPrice() != null) meal.setPrice(req.getPrice());
        if (req.getAvailable() != null) meal.setAvailable(req.getAvailable());
        if (req.getCategoryId() != null) {
            meal.setCategoryId(req.getCategoryId());
        } else if (req.getCategory() != null) {
            meal.setCategoryId(resolveCategoryId(hotelUserId, null, req.getCategory()));
        }
        if (req.getCalories() != null) meal.setCalories(req.getCalories());
        if (req.getProteinG() != null) meal.setProteinG(req.getProteinG());
        if (req.getCarbsG() != null) meal.setCarbsG(req.getCarbsG());
        if (req.getFatG() != null) meal.setFatG(req.getFatG());
        if (req.getAllergens() != null) meal.setAllergens(req.getAllergens());
        if (req.getVegetarian() != null) meal.setVegetarian(req.getVegetarian());
        if (req.getVegan() != null) meal.setVegan(req.getVegan());
        if (req.getPreparationTimeMin() != null) meal.setPreparationTimeMin(req.getPreparationTimeMin());
        if (req.getImageUrl() != null && !req.getImageUrl().isBlank()) meal.setImageUrl(req.getImageUrl().trim());
        if (meal.getNutritionSource() == null && meal.getCalories() != null) {
            meal.setNutritionSource("HOTEL_ESTIMATE");
        }
        return toResponse(mealRepo.save(meal));
    }

    @Transactional
    public MealResponse updateAvailability(Long id, Long hotelUserId, Boolean available) {
        HotelMeal meal = mealRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Meal", id));
        if (!meal.getHotelUserId().equals(hotelUserId))
            throw new com.nutrisphere.exception.ForbiddenException("Not your meal");
            
        if (available != null) {
            meal.setAvailable(available);
        } else {
            meal.setAvailable(!meal.isAvailable());
        }
        return toResponse(mealRepo.save(meal));
    }

    @Transactional
    public void deleteMeal(Long id, Long hotelUserId) {
        HotelMeal meal = mealRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Meal", id));
        if (!meal.getHotelUserId().equals(hotelUserId))
            throw new com.nutrisphere.exception.ForbiddenException("Not your meal");
            
        mealRepo.delete(meal);
    }

    private MealResponse toResponse(HotelMeal m) {
        return toResponse(m, m.getHotelUserId() != null ? loadCategoryNames(m.getHotelUserId()) : Collections.emptyMap());
    }

    private MealResponse toResponse(HotelMeal m, Map<Long, String> catNames) {
        MealResponse r = new MealResponse();
        r.setId(m.getId()); r.setHotelUserId(m.getHotelUserId());
        r.setCategoryId(m.getCategoryId());
        if (m.getCategoryId() != null && catNames.containsKey(m.getCategoryId())) {
            r.setCategory(catNames.get(m.getCategoryId()));
        } else if (m.getCategoryId() != null) {
            if (m.getCategoryId() == 1L) r.setCategory("BREAKFAST");
            else if (m.getCategoryId() == 2L) r.setCategory("LUNCH");
            else if (m.getCategoryId() == 3L) r.setCategory("DINNER");
            else r.setCategory("SNACK");
        } else {
            r.setCategory("LUNCH");
        }
        r.setName(m.getName());
        r.setDescription(m.getDescription()); r.setPrice(m.getPrice());
        r.setCalories(m.getCalories()); r.setProteinG(m.getProteinG());
        r.setCarbsG(m.getCarbsG()); r.setFatG(m.getFatG());
        r.setAllergens(m.getAllergens()); r.setVegetarian(m.getVegetarian());
        r.setVegan(m.getVegan()); r.setPreparationTimeMin(m.getPreparationTimeMin());
        r.setImageUrl(m.getImageUrl() != null && !m.getImageUrl().isBlank() ? m.getImageUrl() : null);
        r.setAvailable(m.isAvailable());
        r.setVerifiedNutrition(m.isVerifiedNutrition());
        r.setNutritionSource(m.getNutritionSource());
        r.setIngredientsJson(m.getIngredientsJson());
        return r;
    }

    private Long resolveCategoryId(Long hotelUserId, Long explicitId, String categoryName) {
        if (explicitId != null) return explicitId;
        if (categoryName == null || categoryName.isBlank()) return null;
        String clean = categoryName.trim().toUpperCase(Locale.ROOT);
        if (categoryRepo != null) {
            List<HotelCategory> existing = categoryRepo.findByHotelUserIdAndActiveTrue(hotelUserId);
            for (HotelCategory c : existing) {
                if (c.getName() != null && c.getName().trim().equalsIgnoreCase(clean)) {
                    return c.getId();
                }
            }
            HotelCategory created = categoryRepo.save(HotelCategory.builder()
                .hotelUserId(hotelUserId).name(clean).active(true).build());
            return created.getId();
        }
        if (clean.contains("BREAKFAST")) return 1L;
        if (clean.contains("LUNCH")) return 2L;
        if (clean.contains("DINNER")) return 3L;
        return 4L;
    }

    private Map<Long, String> loadCategoryNames(Long hotelUserId) {
        if (categoryRepo == null) return Collections.emptyMap();
        return categoryRepo.findByHotelUserIdAndActiveTrue(hotelUserId).stream()
            .filter(c -> c.getId() != null && c.getName() != null)
            .collect(Collectors.toMap(HotelCategory::getId, HotelCategory::getName, (a, b) -> a));
    }

    private String serializeIngredients(Object ingredients) {
        if (ingredients == null) return null;
        try {
            return objectMapper != null ? objectMapper.writeValueAsString(ingredients) : ingredients.toString();
        } catch (Exception e) {
            return null;
        }
    }
}
