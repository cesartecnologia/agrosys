"use client";

import {
  AlertCircle,
  Banknote,
  BarChart3,
  Building2,
  Car,
  ChevronDown,
  CheckCircle2,
  LayoutDashboard,
  FileText,
  Leaf,
  LogOut,
  Menu,
  Sprout,
  X,
  Users
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { CrudModule } from "@/components/CrudModule";
import { Dashboard } from "@/components/Dashboard";
import { LoginScreen } from "@/components/LoginScreen";
import { NfeImporter } from "@/components/NfeImporter";
import { Reports } from "@/components/Reports";
import { MaintenanceWorkspace } from "@/components/MaintenanceWorkspace";
import { AppearanceControls } from "@/components/AppearanceControls";
import { listRecords } from "@/lib/firestore-service";
import { canAccess } from "@/lib/rbac";
import { maintenanceVehicleHref, moduleHref, recordHref } from "@/lib/routes";
import { moduleGroups, modules } from "@/lib/modules";
import type { NotifyPayload, NotifyTone } from "@/lib/notify";
import type { AppRecord, ModuleKey } from "@/types/domain";

type Toast = Required<NotifyPayload> & {
  id: number;
};

const fuelModuleKeys = new Set<ModuleKey>([
  "combustivel",
  "tanques_combustivel",
  "reabastecimentos_tanque",
  "postos_combustiveis"
]);
const hiddenSidebarModuleKeys = new Set<ModuleKey>([
  "tanques_combustivel",
  "reabastecimentos_tanque",
  "postos_combustiveis"
]);

const groupIcons = {
  Empresa: Building2,
  Pessoas: Users,
  Frota: Car,
  Produção: Sprout,
  Financeiro: Banknote,
  Fiscal: FileText
};

export function AppShell({ route = [] }: { route?: string[] }) {
  const router = useRouter();
  const { user, profile, loading, logout } = useAuth();
  const activeKey = (route[0] || "dashboard") as ModuleKey | "dashboard" | "reports";
  const vehicleKey = activeKey === "manutencoes" && route[1] === "veiculo" ? route[2] : undefined;
  const recordId = vehicleKey ? route[4] : route[1] === "novo" ? undefined : route[1];
  const initialCreating = route[1] === "novo" || Boolean(vehicleKey && route[3] === "novo");
  const [expandedGroup, setExpandedGroup] = useState<(typeof moduleGroups)[number] | null>(() => modules.find((module) => module.key === activeKey)?.group ?? (activeKey === "reports" ? "Empresa" : null));
  const [companyName, setCompanyName] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [navigationOpen, setNavigationOpen] = useState(false);

  const allowedModules = useMemo(() => {
    if (!profile) return [];
    return modules.filter((module) => canAccess(profile.role, module));
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    let active = true;

    async function loadCompanyName(force = false) {
      try {
        const records = await listRecords("empresas", 1, { force });
        const company = records[0];
        const nextName = String(company?.nome || company?.razao_social || "");
        if (active) setCompanyName(nextName);
      } catch {
        if (active) setCompanyName("");
      }
    }

    const handleCompanyUpdate = () => {
      void loadCompanyName(true);
    };

    void loadCompanyName();
    window.addEventListener("empresa-updated", handleCompanyUpdate);

    return () => {
      active = false;
      window.removeEventListener("empresa-updated", handleCompanyUpdate);
    };
  }, [profile]);

  useEffect(() => {
    function handleNotify(event: Event) {
      const detail = (event as CustomEvent<NotifyPayload>).detail;
      if (!detail?.message) return;

      const id = Date.now() + Math.random();
      const tone: NotifyTone = detail.tone ?? "info";
      setToasts((current) => [...current.slice(-2), { id, message: detail.message, tone }]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 3600);
    }

    window.addEventListener("agrosys-notify", handleNotify);
    return () => window.removeEventListener("agrosys-notify", handleNotify);
  }, []);

  if (loading) return <main className="center-state">Carregando...</main>;
  if (!user || !profile) return <LoginScreen />;

  const currentModule = allowedModules.find((module) => module.key === activeKey);
  const activeModule = allowedModules.find((module) => module.key === activeKey);

  function activateDashboard() {
    setNavigationOpen(false);
    router.push("/");
  }

  function activateGroup(group: (typeof moduleGroups)[number]) {
    setExpandedGroup((current) => (current === group ? null : group));
  }

  function activateModule(key: ModuleKey | "nfe" | "reports") {
    setNavigationOpen(false);
    router.push(moduleHref(key));
  }

  function openModuleRecord(key: ModuleKey, record: AppRecord) {
    setNavigationOpen(false);
    const nextModule = allowedModules.find((module) => module.key === key);
    if (!nextModule) return;

    if (record.id) router.push(recordHref(key, record.id));
  }

  return (
    <div className={`app-shell${navigationOpen ? " navigation-open" : ""}`}>
      {navigationOpen ? <button className="navigation-scrim" aria-label="Fechar navegação" onClick={() => setNavigationOpen(false)} /> : null}
      <aside className="sidebar" id="app-navigation">
        <div className="sidebar-brand">
          <Leaf size={26} />
          <div>
            <strong>Agro<span>Sys</span></strong>
            <small>{companyName || "Gestão agrícola"}</small>
          </div>
        </div>

        <nav aria-label="Navegação principal">
          <div className="nav-group">
            <button onClick={activateDashboard} className={activeKey === "dashboard" ? "active" : ""}>
              <LayoutDashboard size={16} />
              Painel
            </button>
          </div>
          {moduleGroups.map((group) => {
            const groupModules = allowedModules.filter(
              (module) => module.group === group && !hiddenSidebarModuleKeys.has(module.key)
            );
            const hasFiscalAction = group === "Fiscal" && (profile.role === "admin" || profile.role === "financeiro");
            const hasReportsAction = group === "Empresa";
            if (!groupModules.length && !hasFiscalAction && !hasReportsAction) return null;
            const Icon = groupIcons[group];
            const isExpanded = expandedGroup === group;
            const isActiveGroup =
              activeModule?.group === group ||
              (group === "Fiscal" && activeKey === "nfe") ||
              (group === "Empresa" && activeKey === "reports");
            return (
              <div className={`nav-group ${isExpanded ? "expanded" : ""}`} key={group}>
                <button
                  type="button"
                  className={`nav-heading nav-section-toggle ${isActiveGroup ? "active-group" : ""}`}
                  onClick={() => activateGroup(group)}
                  aria-expanded={isExpanded}
                  aria-label={group === "Empresa" ? "Área da empresa" : group}
                >
                  <Icon size={16} />
                  {group}
                  <ChevronDown className="nav-chevron" size={15} />
                </button>
                {isExpanded ? (
                  <div className="nav-subitems">
                    {groupModules.map((module) => (
                      <button
                        key={module.key}
                        onClick={() => activateModule(module.key)}
                        className={
                          activeKey === module.key ||
                          (module.key === "combustivel" && fuelModuleKeys.has(activeKey as ModuleKey))
                            ? "active"
                            : ""
                        }
                      >
                        {module.key === "users" ? "Usuários" : module.title}
                      </button>
                    ))}
                    {hasFiscalAction && (
                      <button onClick={() => activateModule("nfe")} className={activeKey === "nfe" ? "active" : ""}>
                        Importar nota fiscal
                      </button>
                    )}
                    {hasReportsAction && (
                      <button onClick={() => activateModule("reports")} className={activeKey === "reports" ? "active" : ""}>
                        <BarChart3 size={16} />
                        Relatórios
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <footer className="sidebar-footer">
          <span className="profile-avatar" aria-hidden="true">{profile.nome.slice(0, 1).toLocaleUpperCase("pt-BR")}</span>
          <div>
            <strong>{profile.nome}</strong>
            <span>{profile.role === "admin" ? "Administrador" : profile.role === "operador" ? "Operador" : "Financeiro"}</span>
          </div>
          <button className="icon-button" onClick={logout} title="Sair" aria-label="Sair">
            <LogOut size={18} />
          </button>
        </footer>
      </aside>

      <main className="main-area">
        <header className="workspace-header">
          <button type="button" className="icon-button mobile-navigation-toggle" aria-label={navigationOpen ? "Fechar menu" : "Abrir menu"} aria-controls="app-navigation" aria-expanded={navigationOpen} onClick={() => setNavigationOpen((open) => !open)}>{navigationOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="workspace-location"><span>{companyName || "Minha fazenda"}</span><span aria-hidden="true">/</span><strong>{activeKey === "dashboard" ? "Visão geral" : activeKey === "reports" ? "Relatórios" : activeKey === "nfe" ? "Importar nota fiscal" : currentModule?.title}</strong></div>
          <AppearanceControls />
        </header>
        {activeKey === "dashboard" ? (
          <Dashboard
            allowedModules={allowedModules}
            onNavigate={activateModule}
            onOpenRecord={openModuleRecord}
          />
        ) : activeKey === "reports" ? (
          <Reports allowedModules={allowedModules} />
        ) : activeKey === "nfe" && (profile.role === "admin" || profile.role === "financeiro") ? (
          <NfeImporter />
        ) : currentModule?.key === "manutencoes" && !recordId && !initialCreating ? (
          <MaintenanceWorkspace key={vehicleKey ?? "fleet"} vehicleKey={vehicleKey} />
        ) : currentModule ? (
          <CrudModule
            key={`${currentModule.key}-${recordId ?? (initialCreating ? "new" : "list")}`}
            module={currentModule}
            activeKey={currentModule.key}
            recordId={recordId}
            initialCreating={initialCreating}
            initialValues={initialCreating && vehicleKey ? { veiculo_id: vehicleKey } : undefined}
            onCreate={() => router.push(recordHref(currentModule.key, "novo"))}
            onOpenRecord={(record) => record.id && router.push(recordHref(currentModule.key, record.id))}
            onBack={() => router.push(vehicleKey ? maintenanceVehicleHref(vehicleKey) : moduleHref(currentModule.key))}
            relatedModules={
              fuelModuleKeys.has(currentModule.key) ? allowedModules.filter((module) => fuelModuleKeys.has(module.key)) : []
            }
            onNavigate={activateModule}
          />
        ) : <section className="module-content"><div className="empty-state">Você não tem acesso a esta área.</div></section>}
      </main>

      {toasts.length ? (
        <div className="toast-stack" aria-live="polite" aria-label="Notificações">
          {toasts.map((toast) => {
            const Icon = toast.tone === "error" ? AlertCircle : CheckCircle2;
            return (
              <div className={`app-toast ${toast.tone}`} key={toast.id}>
                <Icon size={18} />
                <span>{toast.message}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
