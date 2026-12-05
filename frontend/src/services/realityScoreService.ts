import api from "./api";

export const calculateRealityScore = (patientUserId: number | string, dietPlanId?: number | string) => 
  api.post("/reality-score/calculate", null, { params: { patientUserId, dietPlanId } }).then(r => r.data.data);

export const getRealityScoreHistory = (patientUserId?: number | string) => 
  api.get("/reality-score/history", { params: { patientUserId } }).then(r => r.data.data);

export default {
  calculateRealityScore,
  getRealityScoreHistory,
};
