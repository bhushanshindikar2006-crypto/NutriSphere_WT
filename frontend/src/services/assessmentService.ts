import api from "./api";

export const getPatientAssessments = (patientUserId?: number | string) => 
  api.get(`/nutrition/assessments/patient/${patientUserId}`).then(r => r.data?.data || r.data);

export const createAssessment = (data: Record<string, any>) => 
  api.post("/nutrition/assessments", data).then(r => r.data?.data || r.data);

export const getAssessmentById = (id: number | string) => 
  api.get(`/nutrition/assessments/${id}`).then(r => r.data?.data || r.data);

export default {
  getPatientAssessments,
  createAssessment,
  getAssessmentById,
};
