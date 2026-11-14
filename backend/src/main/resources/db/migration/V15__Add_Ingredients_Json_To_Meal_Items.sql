-- V15: Add ingredients_json column to meal_items table for storing recipe-level ingredients
ALTER TABLE meal_items ADD COLUMN ingredients_json TEXT NULL;

