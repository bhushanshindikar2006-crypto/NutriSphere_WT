import api from "./api";

export const logFood = (data: Record<string, any>) => 
  api.post("/food-logs", data);

export const getTodayFoodLogs = () => 
  api.get("/food-logs/today");

export const getFoodLogsByDate = (date: string, patientUserId?: number | string) => 
  api.get(`/food-logs/date/${date}`, { params: { patientUserId } });

export const getFoodLogsRange = (from: string, to: string, patientUserId?: number | string) => 
  api.get("/food-logs/range", { params: { from, to, patientUserId } });

export const recordDeviation = (data: Record<string, any>) => 
  api.post("/food-logs/deviations", data);

export const getPlannedVsActual = (date: string, patientUserId?: number | string) => 
  api.get("/food-logs/planned-vs-actual", { params: { date, patientUserId } });

export const updateFoodLog = (id: number | string, data: Record<string, any>) =>
  api.put(`/food-logs/${id}`, data);

export const deleteFoodLog = (id: number | string) =>
  api.delete(`/food-logs/${id}`);

export const foodLogService = {
  logFood,
  getTodayFoodLogs,
  getFoodLogsByDate,
  getFoodLogsRange,
  recordDeviation,
  getPlannedVsActual,
  updateFoodLog,
  deleteFoodLog,
};

export default foodLogService;
