import api from "./api";

export const getAdherenceSummary = (patientUserId?: number | string) => 
  api.get("/adherence/summary", { params: { patientUserId } }).then(r => r.data.data);

export const getBarriers = (patientUserId?: number | string) => 
  api.get("/adherence/barriers", { params: { patientUserId } }).then(r => r.data.data);

export const logBarrier = (data: Record<string, any>) => 
  api.post("/adherence/barriers", data).then(r => r.data.data);

export const getBarrierAnalysis = (patientUserId?: number | string) => 
  api.get("/adherence/analysis", { params: { patientUserId } }).then(r => r.data.data);

export default {
  getAdherenceSummary,
  getBarriers,
  logBarrier,
  getBarrierAnalysis,
};
