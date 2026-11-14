-- V10: Expand notes columns for detailed preparation, alternatives, and micronutrients
ALTER TABLE meal_items MODIFY COLUMN notes VARCHAR(1000);
ALTER TABLE diet_plan_meals MODIFY COLUMN notes VARCHAR(1000);

