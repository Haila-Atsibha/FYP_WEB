"use client";

import React, { createContext, useState, useEffect } from "react";

export const ThemeContext = createContext({
  theme: "light",
  toggleTheme: () => {},
});

function getStoredTheme() {
  if (typeof window === "undefined") return null;
  const stored = localStorage.getItem("app-theme");
  if (stored === "light" || stored === "dark") return stored;
  return "light";
}

function applyThemeClass(theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
  } else {
    root.classList.add("light");
    root.classList.remove("dark");
  }
}

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const resolved = getStoredTheme() || "light";
    setTheme(resolved);
    applyThemeClass(resolved);
  }, []);

  useEffect(() => {
    applyThemeClass(theme);
    try {
      localStorage.setItem("app-theme", theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
