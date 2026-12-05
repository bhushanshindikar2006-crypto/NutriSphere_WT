import api from "./api";

export const logWater = (data: Record<string, any>) => 
  api.post("/water-logs", data);

export const getWaterSummary = (date: string) => 
  api.get("/water-logs/summary", { params: { date } });

export const getTodayWaterLogs = () =>
  api.get("/water-logs/today");

export const getWaterLogsByDate = (date: string) =>
  api.get("/water-logs", { params: { date } });

export const updateWaterLog = (id: number | string, data: Record<string, any>) =>
  api.put(`/water-logs/${id}`, data);

export const deleteWaterLog = (id: number | string) =>
  api.delete(`/water-logs/${id}`);

export const waterLogService = {
  logWater,
  getWaterSummary,
  getTodayWaterLogs,
  getWaterLogsByDate,
  updateWaterLog,
  deleteWaterLog,
};

export default waterLogService;
