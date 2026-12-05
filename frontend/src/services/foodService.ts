import api from "./api";

export const searchFood = (query: string, category?: string, page = 0, size = 20) => 
  api.get("/food", { params: { query, category, page, size } });

export const searchFoods = (query: string, category?: string, page = 0, size = 20) =>
  api.get("/food", { params: { query, category, page, size } });

export const searchUSDA = (query: string) =>
  api.get("/integrations/fooddata/search", { params: { query } });

export const searchOpenFoodFacts = (query: string) =>
  api.get("/integrations/openfoodfacts/search", { params: { query } });

export const getFoodById = (id: number | string) => 
  api.get(`/food/${id}`);

export const createFood = (data: Record<string, any>) => 
  api.post("/food", data);

export const foodService = {
  searchFood,
  searchFoods,
  searchUSDA,
  searchOpenFoodFacts,
  getFoodById,
  createFood,
};

export default foodService;
