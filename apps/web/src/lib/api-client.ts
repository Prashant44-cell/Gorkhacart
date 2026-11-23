import axios from "axios";

// Environment variable for API URL or default to internal /api
const getBaseUrl = () => {

  if (typeof window !== "undefined") {
    return "/api";
  }
  return "http://localhost:3000/api";
};

export const apiClient = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.warn("[API Client Note]:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);
