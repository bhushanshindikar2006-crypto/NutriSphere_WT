import api from "./api";
import { DietPlan } from "../types";

export const getPatientDietPlans = (patientUserId: number | string) => 
  api.get(`/nutrition/diet-plans/patient/${patientUserId}`).then(r => (r.data.data as DietPlan | any));

export const getApprovedDietPlan = (patientUserId: number | string) => 
  api.get(`/nutrition/diet-plans/patient/${patientUserId}/approved`).then(r => (r.data.data as DietPlan | any));

export const getMyDietPlans = () => 
  api.get("/nutrition/diet-plans/my").then(r => (r.data.data as DietPlan | any));

export const getDietitianPlans = () => 
  api.get("/nutrition/diet-plans/dietitian").then(r => (r.data.data as DietPlan | any));

export const getDietPlanById = (id: number | string) => 
  api.get(`/nutrition/diet-plans/${id}`).then(r => (r.data.data as DietPlan | any));

export const createDietPlan = (data: Record<string, any>) => 
  api.post("/nutrition/diet-plans", data).then(r => (r.data.data as DietPlan | any));

export const generateDietPlan = ({ patientUserId, durationDays = 30, startDate }: { patientUserId?: number | string; durationDays?: number; startDate?: string } = {}) => {
  const params = new URLSearchParams({ durationDays: String(durationDays) });
  if (patientUserId) params.set("patientUserId", String(patientUserId));
  if (startDate) params.set("startDate", startDate);
  return api.post(`/nutrition/diet-plans/generate?${params.toString()}`).then(r => (r.data.data as DietPlan | any));
};

export const generateRuleBasedDietPlan = ({ patientUserId, durationDays = 30, startDate }: { patientUserId?: number | string; durationDays?: number; startDate?: string } = {}) => {
  const params = new URLSearchParams({ durationDays: String(durationDays) });
  if (patientUserId) params.set("patientUserId", String(patientUserId));
  if (startDate) params.set("startDate", startDate);
  return api.post(`/nutrition/diet-plans/generate-rule-based?${params.toString()}`).then(r => (r.data.data as DietPlan | any));
};

export const approveDietPlan = (id: number | string, data?: Record<string, any>) => 
  api.post(`/nutrition/diet-plans/${id}/approve`, data || {}).then(r => (r.data.data as DietPlan | any));

export const addMealToPlan = (id: number | string, data?: Record<string, any>) => 
  api.post(`/nutrition/diet-plans/${id}/meals`, data).then(r => (r.data.data as DietPlan | any));

export const getDailyReview = (date: string, patientUserId?: number | string) => {
  const query = patientUserId ? `?patientUserId=${patientUserId}` : "";
  return api.get(`/nutrition/diet-plans/daily-review/${date}${query}`).then(r => (r.data.data as DietPlan | any));
};

export const submitDailyReview = (date: string, payload: Record<string, any>, patientUserId?: number | string) => {
  const query = patientUserId ? `?patientUserId=${patientUserId}` : "";
  return api.post(`/nutrition/diet-plans/daily-review/${date}${query}`, payload).then(r => (r.data.data as DietPlan | any));
};

export default {
  getPatientDietPlans,
  getApprovedDietPlan,
  getMyDietPlans,
  getDietitianPlans,
  getDietPlanById,
  createDietPlan,
  generateDietPlan,
  generateRuleBasedDietPlan,
  approveDietPlan,
  addMealToPlan,
  getDailyReview,
  submitDailyReview,
};
