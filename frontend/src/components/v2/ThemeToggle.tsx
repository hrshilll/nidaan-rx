"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "nidaan_rx_theme";

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const syncFromSystemOrStorage = () => {
      try {
        const saved = window.localStorage.getItem(THEME_KEY);
        const prefersDark =
          saved === "dark" ||
          (saved !== "light" &&
            window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches);
        applyTheme(prefersDark);
        setDark(prefersDark);
      } catch {
        setDark(document.documentElement.classList.contains("dark"));
      }
      setMounted(true);
    };

    syncFromSystemOrStorage();

    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onMediaChange = (e: MediaQueryListEvent) => {
      try {
        if (!window.localStorage.getItem(THEME_KEY)) {
          applyTheme(e.matches);
          setDark(e.matches);
        }
      } catch {
        // Ignore storage restrictions
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY && (e.newValue === "dark" || e.newValue === "light")) {
        const next = e.newValue === "dark";
        applyTheme(next);
        setDark(next);
      }
    };

    mql?.addEventListener?.("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mql?.removeEventListener?.("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // Ignore storage restrictions
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={mounted ? dark : undefined}
      aria-label={mounted && dark ? "Switch to light theme" : "Switch to dark theme"}
      title={mounted && dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`clinical-icon-btn relative overflow-hidden ${className}`}
    >
      <Sun
        aria-hidden="true"
        className={`absolute h-4 w-4 text-warning-text transition-[transform,opacity] duration-[180ms] ease-[var(--ease-out)] ${
          mounted
            ? dark
              ? "rotate-0 scale-100 opacity-100"
              : "-rotate-45 scale-[0.88] opacity-0"
            : "scale-[0.88] opacity-0"
        }`}
      />
      <Moon
        aria-hidden="true"
        className={`absolute h-4 w-4 text-primary-text transition-[transform,opacity] duration-[180ms] ease-[var(--ease-out)] ${
          mounted
            ? dark
              ? "rotate-45 scale-[0.88] opacity-0"
              : "rotate-0 scale-100 opacity-100"
            : "scale-[0.88] opacity-0"
        }`}
      />
    </button>
  );
}
