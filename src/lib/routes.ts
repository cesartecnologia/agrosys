import type { ModuleKey } from "@/types/domain";

export function moduleHref(key: ModuleKey | "reports" | "nfe") {
  return `/modulos/${key}`;
}

export function recordHref(key: ModuleKey, id: string) {
  return `${moduleHref(key)}/${encodeURIComponent(id)}`;
}

export function maintenanceVehicleHref(id: string) {
  return `${moduleHref("manutencoes")}/veiculo/${encodeURIComponent(id)}`;
}

export function maintenanceServiceHref(vehicleId: string, serviceId: string) {
  return `${maintenanceVehicleHref(vehicleId)}/servico/${encodeURIComponent(serviceId)}`;
}
