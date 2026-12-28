"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { listVehicleMaintenance } from "@/lib/firestore-service";
import { formatChoiceLabel, formatDateValue, parseDateValue, toCurrency } from "@/lib/format";
import { maintenanceServiceHref } from "@/lib/routes";
import { SensitiveValue } from "@/components/PreferencesProvider";
import type { AppRecord } from "@/types/domain";

export function VehicleMaintenanceHistory({ vehicle }: { vehicle: AppRecord }) {
  const [records, setRecords] = useState<AppRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const id = String(vehicle.id ?? "").trim();
  const plate = String(vehicle.placa ?? "").trim();

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      setPage(1);
      try { const result = await listVehicleMaintenance(id, plate); if (active) setRecords(result); }
      catch { if (active) setError("Não foi possível carregar o histórico. Tente novamente."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [id, plate, attempt]);

  const sorted = useMemo(() => [...records].sort((a, b) => (parseDateValue(b.data_manutencao)?.getTime() ?? 0) - (parseDateValue(a.data_manutencao)?.getTime() ?? 0) || String(a.id).localeCompare(String(b.id))), [records]);
  return (
    <section className="vehicle-history" aria-label="Histórico de manutenção" aria-busy={loading}>
      <div className="history-heading"><h2>Histórico de manutenção</h2><p>Selecione um serviço para consultar o que foi realizado.</p></div>
      {loading ? <p className="empty-state" role="status">Carregando histórico…</p> : error ? <div className="empty-state" role="alert"><p>{error}</p><button type="button" className="ghost-button" onClick={() => setAttempt((value) => value + 1)}><RefreshCw size={16} />Tentar novamente</button></div> : <>
        <div className="maintenance-summary"><span><strong>{records.length}</strong> serviços registrados</span><span>Total <strong><SensitiveValue>{toCurrency(records.reduce((sum, record) => sum + (Number(record.custo_total) || 0), 0))}</SensitiveValue></strong></span></div>
        <div className="service-list">
          {sorted.slice((page - 1) * 8, page * 8).map((record) => <Link className="service-list-row" href={maintenanceServiceHref(id || plate, String(record.id))} key={record.id}><div className="service-list-main"><span className="service-date">{formatDateValue(record.data_manutencao) || "Sem data"}<span className="service-type">{formatChoiceLabel(record.tipo)}</span></span><strong>{String(record.descricao || "Serviço sem descrição")}</strong></div><span className="service-workshop">{String(record.oficina || "Oficina não informada")}</span><span className="service-list-cost"><SensitiveValue>{toCurrency(Number(record.custo_total) || 0)}</SensitiveValue><ArrowUpRight size={16} /></span></Link>)}
          {!sorted.length ? <div className="empty-state">Nenhuma manutenção registrada.</div> : null}
        </div>
        {sorted.length > 8 ? <nav className="history-pagination" aria-label="Páginas do histórico"><button type="button" className="ghost-button" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button><span>{page} de {Math.ceil(sorted.length / 8)}</span><button type="button" className="ghost-button" disabled={page * 8 >= sorted.length} onClick={() => setPage(page + 1)}>Próxima</button></nav> : null}
      </>}
    </section>
  );
}
