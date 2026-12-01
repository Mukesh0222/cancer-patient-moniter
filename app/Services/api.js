import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API = axios.create({
  // baseURL: "http://192.168.1.44:8000/api",
  // baseURL: "http://127.0.0.1:8000/api",
  baseURL: "https://apihealthcare.leadedge.tech/api",
  timeout: 10000,
});

// Request interceptor
API.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem("accessToken");

      // ❌ Skip token for login/register APIs
      const isAuthRoute =
        config.url.includes("/accounts/login/") ||
        config.url.includes("/accounts/register/");

      if (token && !isAuthRoute) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    } catch (error) {
      return config;
    }
  },
  (error) => Promise.reject(error)
);

export default API;