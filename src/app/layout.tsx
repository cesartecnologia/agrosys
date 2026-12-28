import type { Metadata } from "next";
import "@/app/globals.css";
import "@/app/envios-theme.css";
import "@/app/dashboard.css";
import "@/app/color-theme.css";
import { AuthProvider } from "@/components/AuthProvider";
import { PreferencesProvider } from "@/components/PreferencesProvider";

export const metadata: Metadata = {
  title: "AgroSys",
  description: "Sistema web para gestão de fazendas com foco em cafeicultura.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }]
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="agrosys-app">
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('agrosys.theme');document.documentElement.dataset.theme=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}catch(e){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}` }} />
        <PreferencesProvider><AuthProvider>{children}</AuthProvider></PreferencesProvider>
      </body>
    </html>
  );
}
