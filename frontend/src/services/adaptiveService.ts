import api from "./api";

export const getAdaptiveRecommendations = (patientUserId?: number | string) => 
  api.get("/adaptive/recommendations", { params: { patientUserId } });

export const getPendingRecommendations = (patientUserId?: number | string) =>
  api.get("/adaptive/recommendations/pending", { params: { patientUserId } });

export const generateAdaptivePlan = (data: Record<string, any>) => 
  api.post("/adaptive/generate", data);

export const evaluatePatient = (patientUserId?: number | string) =>
  api.post(`/adaptive/evaluate?patientId=${patientUserId}`);

export const reviewRecommendation = (id: number | string, data: Record<string, any>) => 
  api.post(`/adaptive/recommendations/${id}/review`, data);

export const approveRecommendation = (id: number | string) =>
  api.put(`/adaptive/recommendations/${id}/approve`);

export const rejectRecommendation = (id: number | string, notes?: string) =>
  api.put(`/adaptive/recommendations/${id}/reject`, notes ? { approved: false, notes } : {});

export const implementRecommendation = (id: number | string, notes?: string) =>
  api.post(`/adaptive/recommendations/${id}/implement`, notes ? { approved: true, notes } : {});

export const adaptiveService = {
  getAdaptiveRecommendations,
  getPendingRecommendations,
  generateAdaptivePlan,
  evaluatePatient,
  reviewRecommendation,
  approveRecommendation,
  rejectRecommendation,
  implementRecommendation,
};

export default adaptiveService;
