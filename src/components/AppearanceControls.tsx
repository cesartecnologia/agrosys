"use client";

import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";

export function AppearanceControls({ privacy = true }: { privacy?: boolean }) {
  const { theme, valuesHidden, toggleTheme, togglePrivacy } = usePreferences();
  return <div className="appearance-controls">
    {privacy ? <button type="button" className="appearance-button" onClick={togglePrivacy} aria-pressed={valuesHidden} aria-label={valuesHidden ? "Mostrar valores" : "Ocultar valores"} title={valuesHidden ? "Mostrar valores" : "Ocultar valores"}>{valuesHidden ? <EyeOff size={18} /> : <Eye size={18} />}<span>Privacidade</span></button> : null}
    <button type="button" className="appearance-button" onClick={toggleTheme} aria-pressed={theme === "dark"} aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"} title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}<span>{theme === "dark" ? "Modo claro" : "Modo escuro"}</span></button>
  </div>;
}
