import api from "./api";

export interface ExtractedLabValueDto {
  rawLabel: string;
  canonicalName: string;
  numericValue: number | null;
  measuredValueText: string;
  rawUnit: string;
  normalizedValue: number | null;
  normalizedUnit: string;
  normalRange: string;
  unitConverted: boolean;
  confidence: number;
  confidenceLevel: "HIGH" | "MEDIUM" | "LOW" | "UNPARSEABLE";
  needsManualEntry: boolean;
  extractionSource: string;
  notes?: string | null;
}

export interface LabExtractionPreviewResponse {
  reportId: number | null;
  fileName: string;
  filePath?: string | null;
  fileSize?: number | null;
  extractionMethod: string;
  ocrAvailable: boolean;
  status: string;
  rawTextPreview: string;
  warnings: string[];
  extractedValues: ExtractedLabValueDto[];
}

export const getForPatient = (patientUserId?: number | string) =>
  api.get(`/medical/laboratory/patient/${patientUserId}`).then(r => r.data.data);

export const getById = (id: number | string) =>
  api.get(`/medical/laboratory/${id}`).then(r => r.data.data);

export const getValues = (id: number | string) =>
  api.get(`/medical/laboratory/${id}/values`).then(r => r.data.data);

export const createReport = (data: Record<string, unknown>) =>
  api.post("/medical/laboratory", data).then(r => r.data.data);

export const addValue = (id: number | string, data: Record<string, unknown>) =>
  api.post(`/medical/laboratory/${id}/values`, data).then(r => r.data.data);

export const deleteReport = (id: number | string) =>
  api.delete(`/medical/laboratory/${id}`).then(r => r.data.data);

export const extractLabReport = (file: File, reportId?: number | string) => {
  const formData = new FormData();
  formData.append("file", file);
  if (reportId !== undefined && reportId !== null && reportId !== "") {
    formData.append("reportId", String(reportId));
  }
  return api
    .post<{ data: LabExtractionPreviewResponse }>("/medical/laboratory/extract", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then(r => r.data.data);
};

export const confirmLabValues = (
  reportId: number | string,
  payload: {
    extractionMethod: string;
    values: Array<{
      valueId?: number;
      rawLabel?: string;
      originalExtractedValue?: string;
      parameterName: string;
      value: string;
      unit: string;
      normalRange: string;
      flag?: string;
      confidenceScore?: number;
    }>;
  }
) => api.post(`/medical/laboratory/${reportId}/confirm-values`, payload).then(r => r.data.data);

export const correctLabValue = (
  valueId: number | string,
  correction: { parameterName?: string; value: string; unit?: string; normalRange?: string }
) => api.put(`/medical/laboratory/values/${valueId}`, correction).then(r => r.data.data);

export const getVocabulary = () =>
  api.get< { data: string[] } >("/medical/laboratory/vocabulary").then(r => r.data.data);

export const getLongitudinal = (patientUserId: number | string) =>
  api.get(`/medical/laboratory/patient/${patientUserId}/longitudinal`).then(r => r.data.data);

export const getMyLongitudinal = () =>
  api.get("/medical/laboratory/my/longitudinal").then(r => r.data.data);

export default {
  getForPatient,
  getById,
  getValues,
  createReport,
  addValue,
  deleteReport,
  extractLabReport,
  confirmLabValues,
  correctLabValue,
  getVocabulary,
  getLongitudinal,
  getMyLongitudinal,
};
