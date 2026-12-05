import api from "./api";

// Meals & Menu
export const addMeal = (data: Record<string, any>) => 
  api.post("/hotel/meals", data);

export const getHotelMenu = () => 
  api.get("/hotel/meals");

export const getAllPublicMeals = () => 
  api.get("/hotel/meals/public");

export const getAvailableMeals = () =>
  api.get("/hotel/meals/available");

export const getMealById = (id: number | string) => 
  api.get(`/hotel/meals/${id}`);

export const updateMeal = (id: number | string, data: Record<string, any>) =>
  api.put(`/hotel/meals/${id}`, data);

export const updateMealAvailability = (id: number | string, available: boolean) =>
  api.put(`/hotel/meals/${id}/availability`, { available, isAvailable: available });

export const deleteMeal = (id: number | string) =>
  api.delete(`/hotel/meals/${id}`);

// Orders
export const placeOrder = (data: Record<string, any>) =>
  api.post("/orders", data);

export const getMyOrders = () =>
  api.get("/orders/my");

export const getHotelOrders = () =>
  api.get("/orders/hotel");

export const getOrderById = (id: number | string) =>
  api.get(`/orders/${id}`);

export const updateOrderStatus = (id: number | string, status: string, notes?: string) =>
  api.patch(`/orders/${id}/status`, notes ? { status, notes } : { status });

export const cancelOrder = (id: number | string, notes?: string) =>
  api.post(`/orders/${id}/cancel`, notes ? { notes } : {});

// Profile & Categories
export const getHotelProfile = () =>
  api.get("/hotel/profile");

export const updateHotelProfile = (data: Record<string, any>) =>
  api.put("/hotel/profile", data);

export const getCategories = () =>
  api.get("/hotel/categories");

export const createCategory = (data: Record<string, any>) =>
  api.post("/hotel/categories", data);

export const deleteCategory = (id: number | string) =>
  api.delete(`/hotel/categories/${id}`);

export const hotelService = {
  addMeal,
  getHotelMenu,
  getAllPublicMeals,
  getAvailableMeals,
  getMealById,
  updateMeal,
  updateMealAvailability,
  deleteMeal,
  placeOrder,
  getMyOrders,
  getHotelOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
  getHotelProfile,
  updateHotelProfile,
  getCategories,
  createCategory,
  deleteCategory,
};

export default hotelService;
