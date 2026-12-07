import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { AuthResponse } from "../models/response/AuthResponse";
import { ApiError } from "../models/response/ApiError";


export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

// The access token is stored only in memory (the original code used localStorage).
// This prevents it from being stolen via XSS. After the page reloads,
// store.checkAuth() retrieves a new token using the refresh cookie.
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

// Called when the token could not be refreshed (session lost)
let onAuthLost: (() => void) | null = null;
export const setOnAuthLost = (cb: () => void) => {
  onAuthLost = cb;
};

const $api = axios.create({
  withCredentials: true,
  baseURL: API_URL,
});

$api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});


const AUTH_ROUTES = ["/login", "/registration", "/logout", "/refresh"];

type RetryConfig = InternalAxiosRequestConfig & { _isRetry?: boolean };

// General tip: Parallel 401 requests will trigger only one /refresh
let refreshPromise: Promise<void> | null = null;

$api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest: RetryConfig | undefined = error.config;
    const isAuthRoute = AUTH_ROUTES.some((r) => originalRequest?.url?.startsWith(r));

    if (error.response?.status === 401 && originalRequest && !originalRequest._isRetry && !isAuthRoute) {
      originalRequest._isRetry = true;
      try {
        refreshPromise ??= axios
          .get<AuthResponse>(`${API_URL}/refresh`, { withCredentials: true })
          .then((response) => setAccessToken(response.data.accessToken))
          .finally(() => {
            refreshPromise = null;
          });
        await refreshPromise;
        return $api.request(originalRequest);
      } catch {
        setAccessToken(null);
        onAuthLost?.();
      }
    }
    throw error;
  }
);

export default $api;
