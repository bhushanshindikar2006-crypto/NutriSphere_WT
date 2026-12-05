import api from "./api";

export const getMedicalReports = (patientUserId?: number | string) => 
  api.get(`/medical/reports/patient/${patientUserId}`).then(r => r.data.data);

export const getReportById = (id: number | string) => 
  api.get(`/medical/reports/${id}`).then(r => r.data.data);

export const createReport = (data: Record<string, any>) => 
  api.post("/medical/reports", data).then(r => r.data.data);

export const uploadFile = (file: File, category = "medical", entityType: string | null = null, entityId: number | string | null = null) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("category", category);
  if (entityType) formData.append("entityType", entityType);
  if (entityId) formData.append("entityId", String(entityId));

  return api.post("/files/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }).then(r => r.data.data);
};

export default {
  getMedicalReports,
  getReportById,
  createReport,
  uploadFile,
};
