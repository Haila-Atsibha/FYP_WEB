import axios from "axios";
import { emitToast } from "../context/ToastContext";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://quickserve-api.onrender.com",
  headers: {
    Accept: "application/json",
  },
  withCredentials: false,
  timeout: 60000,
});

// Track cold-start notice so users aren't left staring at a silent spinner on waking hosts
let slowNoticeTimer = null;
let slowNoticeShown = false;
let activeRequests = 0;

function onRequestStart() {
  activeRequests += 1;
  if (typeof window !== "undefined" && !slowNoticeTimer && !slowNoticeShown) {
    slowNoticeTimer = setTimeout(() => {
      if (activeRequests > 0) {
        slowNoticeShown = true;
        emitToast("Waking up the server… this can take a few seconds.", "info", 5000);
      }
      slowNoticeTimer = null;
    }, 4500);
  }
}

function onRequestEnd() {
  activeRequests = Math.max(0, activeRequests - 1);
  if (activeRequests === 0 && slowNoticeTimer) {
    clearTimeout(slowNoticeTimer);
    slowNoticeTimer = null;
  }
}

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    onRequestStart();

    // Let the browser set multipart boundaries automatically.
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      config.headers = config.headers || {};
      delete config.headers["Content-Type"];
    } else {
      config.headers = config.headers || {};
      config.headers["Content-Type"] = "application/json";
    }

    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    onRequestEnd();
    return Promise.reject(error);
  }
);

export const NOTIFICATIONS_UPDATED_EVENT = "qs:notifications-updated";

export function emitNotificationsUpdated(detail = { action: "sync" }) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, { detail }));
  }
}

// Response interceptor for single, deduplicated error handling
api.interceptors.response.use(
  (response) => {
    onRequestEnd();
    const method = response.config?.method?.toLowerCase();
    const url = String(response.config?.url || "");
    if (
      method === "put" &&
      (url.includes("/api/notifications/read-all") ||
        url.includes("/api/notifications/mark-type") ||
        /\/api\/notifications\/[^/]+\/read/.test(url))
    ) {
      emitNotificationsUpdated({ action: "sync", url });
    }
    return response;
  },
  (error) => {
    onRequestEnd();

    // Allow callers to suppress the global toast via config.silent = true
    if (error.config?.silent) {
      return Promise.reject(error);
    }

    if (error.response) {
      const { data, status } = error.response;
      // Don't pop a scary toast for unverified-email redirects handled by login page
      if (data?.message && String(data.message).includes("EMAIL_NOT_VERIFIED|")) {
        return Promise.reject(error);
      }

      if (data && data.message) {
        emitToast(data.message, "error");
      } else if (status >= 500) {
        emitToast("Internal server error. Please try again later.", "error");
      } else if (status >= 400) {
        emitToast("Request failed. Please check your input.", "error");
      }
    } else if (error.request) {
      emitToast("Network error. Please check your internet connection.", "error");
    } else {
      emitToast("An unexpected error occurred.", "error");
    }

    return Promise.reject(error);
  }
);

export default api;
