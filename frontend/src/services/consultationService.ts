import api from "./api";

export const getDoctorConsultations = () => 
  api.get("/medical/consultations").then(r => r.data?.data || r.data);

export const getPatientConsultations = (patientUserId?: number | string) => 
  api.get(`/medical/consultations/patient/${patientUserId}`).then(r => r.data?.data || r.data);

export const createConsultation = (data: Record<string, any>) => 
  api.post("/medical/consultations", data).then(r => r.data?.data || r.data);

export const getConsultationById = (id: number | string) => 
  api.get(`/medical/consultations/${id}`).then(r => r.data?.data || r.data);

export const getMyConsultations = () => 
  api.get("/medical/consultations/patient").then(r => r.data?.data || r.data);

export const verifyConsultationOtp = (id: number | string, otp: string) =>
  api.post(`/medical/consultations/${id}/verify-otp`, { otp }).then(r => r.data?.data || r.data);

export default {
  getDoctorConsultations,
  getPatientConsultations,
  getMyConsultations,
  createConsultation,
  getConsultationById,
  verifyConsultationOtp,
};
