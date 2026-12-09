-- V26: Restore additional culinary dishes from earlier menu commits into hotel_meals
SET @hotel_user_id = (SELECT id FROM users WHERE email = 'kitchen.bkc@nutrisphere.com' LIMIT 1);

INSERT INTO hotel_meals (
    hotel_user_id, category_id, name, description, price, calories, protein_g, carbs_g, fat_g,
    allergens, is_vegetarian, is_vegan, preparation_time_min, image_url, is_available, created_at, updated_at
)
SELECT
    @hotel_user_id, 2,
    'Mediterranean Herb Chicken Bowl',
    'Grilled organic chicken breast, quinoa, roast Mediterranean vegetables, and tahini dressing.',
    290.0, 480.0, 42.0, 40.0, 16.0,
    'Sesame', 0, 0, 25,
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500', 1, NOW(), NOW()
WHERE @hotel_user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM hotel_meals WHERE name = 'Mediterranean Herb Chicken Bowl');

INSERT INTO hotel_meals (
    hotel_user_id, category_id, name, description, price, calories, protein_g, carbs_g, fat_g,
    allergens, is_vegetarian, is_vegan, preparation_time_min, image_url, is_available, created_at, updated_at
)
SELECT
    @hotel_user_id, 3,
    'Wild Salmon & Steamed Asparagus',
    'Pan-seared Alaskan sockeye salmon with lemon zest and garlic-steamed tender asparagus.',
    420.0, 520.0, 38.0, 14.0, 28.0,
    'Fish', 0, 0, 25,
    'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=500', 1, NOW(), NOW()
WHERE @hotel_user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM hotel_meals WHERE name = 'Wild Salmon & Steamed Asparagus');

INSERT INTO hotel_meals (
    hotel_user_id, category_id, name, description, price, calories, protein_g, carbs_g, fat_g,
    allergens, is_vegetarian, is_vegan, preparation_time_min, image_url, is_available, created_at, updated_at
)
SELECT
    @hotel_user_id, 1,
    'Steel-Cut Berry Protein Oatmeal',
    'Slow-simmered organic oats topped with fresh blueberries, chia seeds, and clean whey isolate.',
    180.0, 360.0, 18.0, 52.0, 8.0,
    'Dairy, Gluten', 1, 0, 15,
    'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=500', 1, NOW(), NOW()
WHERE @hotel_user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM hotel_meals WHERE name = 'Steel-Cut Berry Protein Oatmeal');

INSERT INTO hotel_meals (
    hotel_user_id, category_id, name, description, price, calories, protein_g, carbs_g, fat_g,
    allergens, is_vegetarian, is_vegan, preparation_time_min, image_url, is_available, created_at, updated_at
)
SELECT
    @hotel_user_id, 2,
    'Crispy Tofu & Edamame Power Salad',
    'Baked sesame tofu cubes, baby kale, shelled edamame, and ginger-miso glaze.',
    260.0, 410.0, 26.0, 34.0, 18.0,
    'Soy, Sesame', 1, 1, 20,
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', 1, NOW(), NOW()
WHERE @hotel_user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM hotel_meals WHERE name = 'Crispy Tofu & Edamame Power Salad');
