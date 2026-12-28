"use client";

import { ArrowUpRight, Banknote, Bell, Check, Droplets, Sprout, Tractor } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SensitiveValue, usePreferences } from "@/components/PreferencesProvider";
import { toCurrency } from "@/lib/format";
import type { AppRecord, ModuleKey } from "@/types/domain";

type OverviewData = {
  sacas: number; litrosCafe: number; gastosPagosMes: number; gastosManutencoesMes: number;
  veiculosAtivos: number; manutencoesTotal: number; consumoSemanal: number;
  saldoTanques: number; capacidadeTanques: number;
  weeklyBars: { dateLabel: string; label: string; value: number; isToday: boolean }[];
  producaoPorFazenda: { label: string; value: number }[];
  pendingRows: { id: string; name: string; date: string; value: string; status: string; tone: string }[];
  notifications: { record: AppRecord; title: string; date: string; overdue: boolean; value: string }[];
};
type Props = { data: OverviewData; allowedKeys: Set<ModuleKey>; onNavigate: (key: ModuleKey) => void; onOpenRecord: (key: ModuleKey, record: AppRecord) => void };
const number = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export function FarmOverview({ data, allowedKeys, onNavigate, onOpenRecord }: Props) {
  const { valuesHidden } = usePreferences();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [allPending, setAllPending] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const maximum = Math.max(1, ...data.weeklyBars.map((day) => day.value));
  const productionMaximum = Math.max(1, ...data.producaoPorFazenda.map((farm) => farm.value));
  const level = data.capacidadeTanques ? Math.min(100, Math.max(0, data.saldoTanques / data.capacidadeTanques * 100)) : 0;
  const pending = allPending ? data.pendingRows : data.pendingRows.slice(0, 3);

  useEffect(() => {
    if (!notificationsOpen) return;
    function closeOutside(event: PointerEvent) { if (!notificationsRef.current?.contains(event.target as Node)) setNotificationsOpen(false); }
    function closeEscape(event: KeyboardEvent) { if (event.key === "Escape") setNotificationsOpen(false); }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [notificationsOpen]);

  return <section className="farm-dashboard">
    <header className="farm-heading"><div><h1>Visão geral da fazenda</h1><p>Produção, frota e finanças em um só lugar.</p></div>
      <div className="farm-notifications" ref={notificationsRef}>
        <button type="button" className="appearance-button notification-button" aria-label="Notificações" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={19} />{data.notifications.length ? <span className="notification-dot" /> : null}</button>
        {notificationsOpen ? <section className="farm-notification-menu" aria-label="Notificações"><header><h2>Vencimentos</h2><span>{data.notifications.length} pendências</span></header>{data.notifications.length ? data.notifications.slice(0, 5).map((item) => <button key={String(item.record.id)} type="button" onClick={() => onOpenRecord("saidas", item.record)}><span><strong>{item.title}</strong><small>{item.overdue ? "Vencida" : "Vence hoje"} · {item.date}</small></span><strong><SensitiveValue>{item.value}</SensitiveValue></strong></button>) : <p>Está tudo em dia.</p>}</section> : null}
      </div>
    </header>

    <section className="farm-metrics" aria-label="Resumo da fazenda">
      <article className="farm-metric"><header><span>Colheita</span><Sprout size={19} /></header><strong className="farm-metric-value"><SensitiveValue>{number(data.sacas)} <small>sc</small></SensitiveValue></strong><footer><span><SensitiveValue>{number(data.litrosCafe)}</SensitiveValue> litros colhidos</span><button type="button" aria-label="Ver colheitas" disabled={!allowedKeys.has("colheitas")} onClick={() => onNavigate("colheitas")}><ArrowUpRight size={17} /></button></footer></article>
      <article className="farm-metric"><header><span>Despesas do mês</span><Banknote size={19} /></header><strong className="farm-metric-value"><SensitiveValue>{toCurrency(data.gastosPagosMes)}</SensitiveValue></strong><footer><span><SensitiveValue>{toCurrency(data.gastosManutencoesMes)}</SensitiveValue> em manutenção</span><button type="button" aria-label="Ver despesas" disabled={!allowedKeys.has("saidas")} onClick={() => onNavigate("saidas")}><ArrowUpRight size={17} /></button></footer></article>
      <article className="farm-metric"><header><span>Frota ativa</span><Tractor size={19} /></header><strong className="farm-metric-value"><SensitiveValue>{number(data.veiculosAtivos)} <small>veículos</small></SensitiveValue></strong><footer><span><SensitiveValue>{number(data.manutencoesTotal)}</SensitiveValue> manutenções realizadas</span><button type="button" aria-label="Ver veículos" disabled={!allowedKeys.has("veiculos")} onClick={() => onNavigate("veiculos")}><ArrowUpRight size={17} /></button></footer></article>
    </section>

    <section className="farm-panel-grid" aria-label="Acompanhamento da fazenda">
      <article className="farm-panel consumption-panel"><header className="farm-panel-heading"><div><h2>Consumo de combustível</h2><p>Últimos 7 dias</p></div><strong><SensitiveValue>{number(data.consumoSemanal)} <small>L</small></SensitiveValue></strong></header>
        {valuesHidden ? <div className="chart-private"><span>••••</span><p>Valores ocultos</p></div> : <div className="farm-consumption-chart" role="img" aria-label={`Consumo nos últimos sete dias: ${data.weeklyBars.map((day) => `${day.label}, ${number(day.value)} litros`).join("; ")}`}>
          <div className="farm-chart-scale" aria-hidden="true"><span>{number(maximum)} L</span><span>{number(maximum / 2)} L</span><span>0 L</span></div>
          <div className="farm-chart-bars" aria-hidden="true">{data.weeklyBars.map((day) => <div className="farm-chart-day" key={day.dateLabel}><div className="farm-chart-column"><span className={day.isToday ? "today" : ""} style={{ height: `${day.value / maximum * 100}%` }} title={`${day.dateLabel}: ${number(day.value)} L`} /></div><span>{day.label}</span></div>)}</div>
        </div>}
        <footer className="farm-panel-footer"><span>Abastecimentos da semana</span>{allowedKeys.has("combustivel") ? <button type="button" className="text-action" onClick={() => onNavigate("combustivel")}>Ver abastecimentos<ArrowUpRight size={15} /></button> : null}</footer>
      </article>

      <article className="farm-panel production-panel-new"><header className="farm-panel-heading"><div><h2>Produção por fazenda</h2><p>Colheitas registradas</p></div><Sprout size={20} /></header>
        {valuesHidden ? <div className="chart-private"><span>••••</span><p>Valores ocultos</p></div> : data.producaoPorFazenda.length ? <div className="farm-production-chart">{data.producaoPorFazenda.map((farm) => <div className="farm-production-row" key={farm.label}><div><span>{farm.label}</span><strong>{number(farm.value)} sc</strong></div><div className="farm-production-track" role="img" aria-label={`${farm.label}: ${number(farm.value)} sacas`}><span style={{ width: `${farm.value / productionMaximum * 100}%` }} /></div></div>)}</div> : <div className="farm-panel-empty"><Sprout size={25} /><p>Nenhuma colheita registrada.</p></div>}
        <footer className="farm-panel-footer"><span>Produção acumulada</span>{allowedKeys.has("colheitas") ? <button type="button" className="text-action" onClick={() => onNavigate("colheitas")}>Ver colheitas<ArrowUpRight size={15} /></button> : null}</footer>
      </article>

      <article className="farm-panel fuel-reserve-panel"><header className="farm-panel-heading"><div><h2>Reserva de combustível</h2><p>Tanques da fazenda</p></div><Droplets size={20} /></header>
        <div className="farm-fuel-content">
          <div className="fuel-ring" style={{ background: valuesHidden ? "var(--surface-soft)" : `conic-gradient(var(--accent) ${level}%, var(--surface-soft) 0)` }} aria-hidden="true"><div><strong><SensitiveValue>{number(level)}%</SensitiveValue></strong><span>disponível</span></div></div>
          <div className="fuel-figures"><div><span>Disponível</span><strong><SensitiveValue>{number(data.saldoTanques)} L</SensitiveValue></strong></div><div><span>Capacidade total</span><strong><SensitiveValue>{number(data.capacidadeTanques)} L</SensitiveValue></strong></div></div>
        </div>
        <footer className="farm-panel-footer"><span>Estoque atual</span>{allowedKeys.has("tanques_combustivel") ? <button type="button" className="text-action" onClick={() => onNavigate("tanques_combustivel")}>Ver tanques<ArrowUpRight size={15} /></button> : null}</footer>
      </article>

      <article className="farm-panel commitments-panel"><header className="farm-panel-heading"><div><h2>Próximos compromissos</h2><p>Contas e serviços previstos</p></div>{data.pendingRows.length > 3 ? <button type="button" className="text-action" onClick={() => setAllPending(!allPending)} aria-expanded={allPending}>{allPending ? "Ver menos" : "Ver todos"}</button> : null}</header>
        {pending.length ? <div className="farm-commitments">{pending.map((item) => <div className="farm-commitment" key={item.id}><div><strong>{item.name}</strong><span><span className={`commitment-status ${item.tone === "yellow" ? "overdue" : ""}`}>{item.status}</span>{item.date}</span></div><strong><SensitiveValue>{item.value}</SensitiveValue></strong></div>)}</div> : <div className="farm-panel-empty"><Check size={25} /><p>Nenhum compromisso pendente.</p></div>}
        <footer className="farm-panel-footer"><span>Vencimentos e manutenções</span>{allowedKeys.has("saidas") ? <button type="button" className="text-action" onClick={() => onNavigate("saidas")}>Ver contas<ArrowUpRight size={15} /></button> : null}</footer>
      </article>
    </section>
  </section>;
}
