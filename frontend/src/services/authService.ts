import api from "./api";

export const login = async (email: string, password: string, totpCode?: string) => {
  const response = await api.post("/auth/login", { email, password, totpCode });
  const data = response.data.data;
  if (data?.accessToken) {
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("user", JSON.stringify(data));
  }
  return data;
};

export const register = async (userData: Record<string, any>) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

export const logout = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("user");
};

export const getCurrentUser = () => {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
};

export const setup2fa = () => api.post("/auth/2fa/setup").then((r) => r.data.data);
export const enable2fa = (code: string) => api.post("/auth/2fa/enable", { code }).then((r) => r.data.data);
export const disable2fa = (code?: string) => api.post("/auth/2fa/disable", { code }).then((r) => r.data.data);
export const getMe = () => api.get("/auth/me").then((r) => r.data.data);
