"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Car, Plus, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { listMaintenanceFleet } from "@/lib/firestore-service";
import { formatChoiceLabel, formatDateValue, normalizeSearch, toCurrency } from "@/lib/format";
import { groupMaintenance } from "@/lib/maintenance";
import { maintenanceServiceHref, maintenanceVehicleHref, moduleHref, recordHref } from "@/lib/routes";
import { SensitiveValue } from "@/components/PreferencesProvider";
import type { AppRecord } from "@/types/domain";

export function MaintenanceWorkspace({ vehicleKey }: { vehicleKey?: string }) {
  const [data, setData] = useState<{ vehicles: AppRecord[]; services: AppRecord[] }>({ vehicles: [], services: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("todos");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try { const result = await listMaintenanceFleet(); if (active) setData(result); }
      catch { if (active) setError("Não foi possível carregar as manutenções. Tente novamente."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [attempt]);

  const groups = useMemo(() => groupMaintenance(data.vehicles, data.services), [data]);
  const selected = vehicleKey ? groups.find((group) => group.key === vehicleKey || String(group.vehicle.placa ?? "") === vehicleKey) : undefined;
  const filteredGroups = groups.filter((group) => normalizeSearch([group.vehicle.placa, group.vehicle.marca, group.vehicle.modelo, group.vehicle.tipo].join(" ")).includes(normalizeSearch(search)));
  const filteredServices = (selected?.services ?? []).filter((service) => (type === "todos" || service.tipo === type) && normalizeSearch([service.descricao, service.oficina, service.responsavel, formatDateValue(service.data_manutencao)].join(" ")).includes(normalizeSearch(search)));
  const items = selected ? filteredServices : filteredGroups;
  const totalPages = Math.max(1, Math.ceil(items.length / 12));
  const currentPage = Math.min(page, totalPages);
  const plate = String(selected?.vehicle.placa || vehicleKey || "");
  const vehicleName = selected ? [selected.vehicle.marca, selected.vehicle.modelo].filter(Boolean).join(" ") : "";

  return (
    <section className="module-content maintenance-workspace">
      {vehicleKey ? <Link className="back-link" href={moduleHref("manutencoes")}><ArrowLeft size={16} />Todos os veículos</Link> : null}
      <div className="module-intro"><div><span className="eyebrow">FROTA / MANUTENÇÕES</span><h1>{vehicleKey ? plate : "Manutenções por veículo"}</h1><p>{vehicleKey ? vehicleName : "Selecione um veículo ou placa para consultar os serviços realizados."}</p></div><Link className="primary-link" href={selected ? `${maintenanceVehicleHref(String(selected.vehicle.placa || selected.key))}/novo` : recordHref("manutencoes", "novo")}><Plus size={16} />Nova manutenção</Link></div>
      {selected && !loading && !error ? <div className="maintenance-summary"><span><strong>{selected.services.length}</strong> serviços registrados</span><span>Total <strong><SensitiveValue>{toCurrency(selected.services.reduce((sum, service) => sum + (Number(service.custo_total) || 0), 0))}</SensitiveValue></strong></span><span>Último serviço <strong>{formatDateValue(selected.services[0]?.data_manutencao) || "—"}</strong></span></div> : null}
      <div className="toolbar"><label className="search-box"><Search size={17} /><input aria-label={vehicleKey ? "Pesquisar serviços ou datas" : "Pesquisar veículo ou placa"} placeholder={vehicleKey ? "Pesquisar serviços, oficina ou data" : "Pesquisar placa, veículo ou marca"} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><div className="row-actions">{vehicleKey ? <label><span className="sr-only">Tipo de manutenção</span><select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}><option value="todos">Todos os tipos</option><option value="preventiva">Preventiva</option><option value="corretiva">Corretiva</option></select></label> : <span className="result-caption">{filteredGroups.length} veículos</span>}<button className="icon-button" type="button" title="Atualizar manutenções" onClick={() => setAttempt((value) => value + 1)}><RefreshCw size={17} /></button></div></div>
      {loading ? <div className="empty-state" role="status">Carregando manutenções…</div> : error ? <div className="empty-state" role="alert"><p>{error}</p><button className="ghost-button" type="button" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</button></div> : vehicleKey && !selected ? <div className="empty-state">Veículo não encontrado.</div> : selected ? (
        <section className="service-list" aria-label="Serviços do veículo">
          <header><span>Data e serviço</span><span>Oficina</span><span>Custo</span></header>
          {filteredServices.slice((currentPage - 1) * 12, currentPage * 12).map((service) => <Link key={service.id} href={maintenanceServiceHref(selected.key, String(service.id))} className="service-list-row"><div className="service-list-main"><span className="service-date">{formatDateValue(service.data_manutencao) || "Sem data"}<span className="service-type">{formatChoiceLabel(service.tipo)}</span></span><strong>{String(service.descricao || "Serviço sem descrição")}</strong></div><span className="service-workshop">{String(service.oficina || "Não informada")}</span><span className="service-list-cost"><SensitiveValue>{toCurrency(Number(service.custo_total) || 0)}</SensitiveValue><ArrowUpRight size={16} /></span></Link>)}
          {!filteredServices.length ? <div className="empty-state">Nenhuma manutenção encontrada para este veículo.</div> : null}
        </section>
      ) : (
        <div className="maintenance-vehicle-grid">{filteredGroups.slice((currentPage - 1) * 12, currentPage * 12).map((group) => <Link className="maintenance-vehicle-card" href={maintenanceVehicleHref(group.key)} key={group.key}><div className="maintenance-vehicle-top"><span className="neutral-icon"><Car size={22} /></span><ArrowUpRight size={17} /></div><div className="maintenance-vehicle-identity"><strong>{String(group.vehicle.placa || group.key)}</strong><span>{[group.vehicle.marca, group.vehicle.modelo].filter(Boolean).join(" ") || "Veículo sem modelo informado"}</span></div><footer><span>{group.services.length} {group.services.length === 1 ? "manutenção" : "manutenções"}</span><span>{formatDateValue(group.services[0]?.data_manutencao) || "Sem serviços"}</span></footer></Link>)}{!filteredGroups.length ? <div className="empty-state">Nenhum veículo encontrado.</div> : null}</div>
      )}
      {!loading && !error && totalPages > 1 ? <nav className="history-pagination" aria-label="Paginação das manutenções"><button className="ghost-button" type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Anterior</button><span>{currentPage} de {totalPages}</span><button className="ghost-button" type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Próxima</button></nav> : null}
    </section>
  );
}
