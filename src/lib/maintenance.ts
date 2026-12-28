import { parseDateValue } from "@/lib/format";
import type { AppRecord } from "@/types/domain";

export type MaintenanceGroup = { key: string; vehicle: AppRecord; services: AppRecord[] };

export function groupMaintenance(vehicles: AppRecord[], services: AppRecord[]) {
  const groups = new Map<string, MaintenanceGroup>();
  const references = new Map<string, string>();
  const normalize = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase("pt-BR");
  for (const vehicle of vehicles) {
    const key = String(vehicle.id || vehicle.placa || "").trim();
    if (!key) continue;
    groups.set(key, { key, vehicle, services: [] });
    for (const ref of [vehicle.id, vehicle.placa]) if (normalize(ref)) references.set(normalize(ref), key);
  }
  for (const service of services) {
    const reference = String(service.veiculo_id ?? "").trim();
    const key = references.get(normalize(reference)) ?? (reference || "sem-veiculo");
    if (!groups.has(key)) groups.set(key, { key, vehicle: { id: key, placa: reference || "Sem veículo informado", modelo: "Cadastro não localizado" }, services: [] });
    groups.get(key)!.services.push(service);
  }
  for (const group of groups.values()) {
    group.services.sort((a, b) => (parseDateValue(b.data_manutencao)?.getTime() ?? 0) - (parseDateValue(a.data_manutencao)?.getTime() ?? 0) || String(a.id).localeCompare(String(b.id)));
  }
  return [...groups.values()].sort((a, b) => String(a.vehicle.placa ?? a.key).localeCompare(String(b.vehicle.placa ?? b.key), "pt-BR"));
}
