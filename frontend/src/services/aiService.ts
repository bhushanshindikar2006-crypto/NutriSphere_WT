import api from "./api";

export const queryAI = (data: Record<string, any>) => 
  api.post("/ai/query", data).then(r => r.data.data);

export const getAIRecommendations = (data: Record<string, any>) => 
  api.post("/ai/recommendations", data).then(r => r.data.data);

export const getAISummary = (patientUserId?: number | string) => 
  api.get(`/ai/summary/${patientUserId}`).then(r => r.data.data);

export default {
  queryAI,
  getAIRecommendations,
  getAISummary,
};
