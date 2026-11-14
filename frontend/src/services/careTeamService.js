import api from "./api";

export const getOverview = () =>
  api.get("/care-team/overview").then((r) => r.data?.data || r.data);

export const getMessages = (targetUserId) =>
  api.get(`/care-team/messages?targetUserId=${targetUserId}`).then((r) => r.data?.data || r.data);

export const sendMessage = (data) =>
  api.post("/care-team/messages", data).then((r) => r.data?.data || r.data);

export const markMessagesRead = (senderUserId) =>
  api.post(`/care-team/messages/read?senderUserId=${senderUserId}`).then((r) => r.data?.data || r.data);

export const getUnreadCounts = () =>
  api.get("/care-team/messages/unread-counts").then((r) => r.data?.data || r.data);

export const getAppointments = (status) => {
  const url = status && status !== "ALL" ? `/care-team/appointments?status=${status}` : "/care-team/appointments";
  return api.get(url).then((r) => r.data?.data || r.data);
};

export const bookAppointment = (data) =>
  api.post("/care-team/appointments", data).then((r) => r.data?.data || r.data);

export const cancelAppointment = (id, reason) =>
  api.put(`/care-team/appointments/${id}/cancel`, { reason }).then((r) => r.data?.data || r.data);

export const rescheduleAppointment = (id, appointmentDate, reason) =>
  api.put(`/care-team/appointments/${id}/reschedule`, { appointmentDate, reason }).then((r) => r.data?.data || r.data);

export const getInstructions = () =>
  api.get("/care-team/instructions").then((r) => r.data?.data || r.data);

export const getConsultations = () =>
  api.get("/medical/consultations/patient").then((r) => r.data?.data || r.data);

export default {
  getOverview,
  getMessages,
  sendMessage,
  markMessagesRead,
  getUnreadCounts,
  getAppointments,
  bookAppointment,
  cancelAppointment,
  rescheduleAppointment,
  getInstructions,
  getConsultations
};

