import api from "./api";

export const getAnalytics = (params?: Record<string, any>) =>
  api.get("/nutrition/progress/analytics", { params }).then((r) => r.data.data);

export const recordMeasurement = (data: Record<string, any>) =>
  api.post("/nutrition/progress/measurements", data).then((r) => r.data.data);

export const updateMeasurement = (id: number | string, data: Record<string, any>) =>
  api.put(`/nutrition/progress/measurements/${id}`, data).then((r) => r.data.data);

export const deleteMeasurement = (id: number | string) =>
  api.delete(`/nutrition/progress/measurements/${id}`).then((r) => r.data.data);

export const getMyMeasurements = () =>
  api.get("/nutrition/progress/measurements").then((r) => r.data.data);

export const getMeasurements = (patientUserId?: number | string) =>
  api.get(`/nutrition/progress/measurements/${patientUserId}`).then((r) => r.data.data);

export const getProgress = (patientUserId?: number | string) =>
  api.get(`/nutrition/progress/${patientUserId}`).then((r) => r.data.data);

export const getWaterLogsRange = (startDate: string, endDate: string, patientUserId?: number | string) =>
  api.get("/water-logs/range", { params: { startDate, endDate, patientUserId } }).then((r) => r.data.data);

export const logWater = (data: Record<string, any>) =>
  api.post("/water-logs", data).then((r) => r.data.data);

export default {
  getAnalytics,
  recordMeasurement,
  updateMeasurement,
  deleteMeasurement,
  getMyMeasurements,
  getMeasurements,
  getProgress,
  getWaterLogsRange,
  logWater,
};
