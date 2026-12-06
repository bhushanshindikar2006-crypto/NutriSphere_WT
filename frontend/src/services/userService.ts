import api from "./api";

export const getProfile = () => 
  api.get("/users/profile").then(r => r.data.data);

export const updateProfile = (data: Record<string, any>) => 
  api.put("/users/profile", data).then(r => r.data.data);

export const changePassword = (data: Record<string, any>) => 
  api.post("/users/change-password", data).then(r => r.data.data);

export const getPreferences = () =>
  api.get("/users/preferences").then(r => r.data.data);

export const updatePreferences = (data: Record<string, any>) =>
  api.put("/users/preferences", data).then(r => r.data.data);

export default {
  getProfile,
  updateProfile,
  changePassword,
  getPreferences,
  updatePreferences,
};
