import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000",
  withCredentials: true,
});

export const getMe = () => API.get("/auth/me");
export const logout = () => API.post("/auth/logout");
export const getValidationRules = () => API.get("/api/validation-rules");
export const toggleRule = (id, active) =>
  API.patch(`/api/validation-rules/${id}`, { active });
export const bulkToggleRules = (ids, active) =>
  API.post("/api/validation-rules/bulk", { ids, active });

export default API;
