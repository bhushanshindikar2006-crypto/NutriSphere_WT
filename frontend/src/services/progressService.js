import api from "./api";

export const getAnalytics = (params) =>
  api.get("/nutrition/progress/analytics", { params }).then((r) => r.data.data);

export const recordMeasurement = (data) =>
  api.post("/nutrition/progress/measurements", data).then((r) => r.data.data);

export const updateMeasurement = (id, data) =>
  api.put(`/nutrition/progress/measurements/${id}`, data).then((r) => r.data.data);

export const deleteMeasurement = (id) =>
  api.delete(`/nutrition/progress/measurements/${id}`).then((r) => r.data.data);

export const getMyMeasurements = () =>
  api.get("/nutrition/progress/measurements").then((r) => r.data.data);

export const getMeasurements = (patientUserId) =>
  api.get(`/nutrition/progress/measurements/${patientUserId}`).then((r) => r.data.data);

export const getProgress = (patientUserId) =>
  api.get(`/nutrition/progress/${patientUserId}`).then((r) => r.data.data);

export const getWaterLogsRange = (startDate, endDate, patientUserId) =>
  api.get("/water-logs/range", { params: { startDate, endDate, patientUserId } }).then((r) => r.data.data);

export const logWater = (data) =>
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
