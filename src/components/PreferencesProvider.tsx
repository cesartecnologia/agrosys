"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

type Theme = "light" | "dark";
type Preferences = { theme: Theme; valuesHidden: boolean; toggleTheme: () => void; togglePrivacy: () => void };
const PreferencesContext = createContext<Preferences | null>(null);
const CHANGE_EVENT = "agrosys-preferences";
let sessionTheme: Theme | null = null;
let sessionPrivacy: boolean | null = null;

function stored(key: string) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function readTheme(): Theme {
  const preference = sessionTheme ?? stored("agrosys.theme");
  if (preference === "light" || preference === "dark") return preference;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readPrivacy() {
  return sessionPrivacy ?? stored("agrosys.privacy") === "hidden";
}

function applyTheme() {
  document.documentElement.dataset.theme = readTheme();
}

function subscribe(onChange: () => void) {
  function update() { applyTheme(); onChange(); }
  function storageChanged(event: StorageEvent) {
    if (event.key && !["agrosys.theme", "agrosys.privacy"].includes(event.key)) return;
    sessionTheme = null;
    sessionPrivacy = null;
    update();
  }
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener(CHANGE_EVENT, update);
  window.addEventListener("storage", storageChanged);
  media.addEventListener("change", update);
  applyTheme();
  return () => {
    window.removeEventListener(CHANGE_EVENT, update);
    window.removeEventListener("storage", storageChanged);
    media.removeEventListener("change", update);
  };
}

function toggleTheme() {
  sessionTheme = readTheme() === "dark" ? "light" : "dark";
  try { window.localStorage.setItem("agrosys.theme", sessionTheme); } catch { /* Keep the preference for this visit. */ }
  applyTheme();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function togglePrivacy() {
  sessionPrivacy = !readPrivacy();
  try { window.localStorage.setItem("agrosys.privacy", sessionPrivacy ? "hidden" : "visible"); } catch { /* Keep the preference for this visit. */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "light" as Theme);
  const valuesHidden = useSyncExternalStore(subscribe, readPrivacy, () => false);
  const value = useMemo(() => ({ theme, valuesHidden, toggleTheme, togglePrivacy }), [theme, valuesHidden]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error("PreferencesProvider is required.");
  return preferences;
}

export function SensitiveValue({ children }: { children: ReactNode }) {
  const { valuesHidden } = usePreferences();
  return valuesHidden ? <span className="hidden-value" aria-label="Valor oculto">••••</span> : <>{children}</>;
}
