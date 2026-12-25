"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const ToastContext = createContext(null);

let globalToastFn = null;
let lastToastKey = "";
let lastToastAt = 0;

/**
 * Trigger a toast notification from non-React modules (e.g. Axios interceptors).
 * Deduplicates identical messages fired within 1.5s to prevent double-toasting.
 */
export function emitToast(message, type = "info", duration = 4500) {
  if (!message || !globalToastFn) return;
  const now = Date.now();
  const key = `${type}:${message}`;
  if (key === lastToastKey && now - lastToastAt < 1500) return;
  lastToastKey = key;
  lastToastAt = now;
  globalToastFn(message, type, duration);
}

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info", duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  useEffect(() => {
    globalToastFn = showToast;
    return () => {
      if (globalToastFn === showToast) globalToastFn = null;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, removeToast, toasts }}>
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
