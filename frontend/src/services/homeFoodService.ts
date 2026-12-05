import api from "./api";

export const getInventory = () => 
  api.get("/home-food/inventory");

export const addInventoryItem = (data: Record<string, any>) => 
  api.post("/home-food/inventory", data);

export const removeInventoryItem = (id: number | string) => 
  api.delete(`/home-food/inventory/${id}`);

export const getSuggestions = () => 
  api.get("/home-food/suggestions");

export const getMealSuggestions = () =>
  api.get("/home-food/suggestions");

export const generateSuggestions = (data: Record<string, any>) =>
  api.post("/home-food/suggestions/generate", data);

export const homeFoodService = {
  getInventory,
  addInventoryItem,
  removeInventoryItem,
  getSuggestions,
  getMealSuggestions,
  generateSuggestions,
};

export default homeFoodService;
