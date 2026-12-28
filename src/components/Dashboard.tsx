"use client";

import { useEffect, useMemo, useState } from "react";
import { FarmOverview } from "@/components/FarmOverview";
import { listRecords } from "@/lib/firestore-service";
import { formatDateValue, parseDateValue, toCurrency } from "@/lib/format";
import type { AppRecord, ModuleConfig, ModuleKey } from "@/types/domain";

type Props = {
  allowedModules: ModuleConfig[];
  onNavigate: (key: ModuleKey) => void;
  onOpenRecord: (key: ModuleKey, record: AppRecord) => void;
};

type DashboardData = Record<string, AppRecord[]>;
type PendingRow = {
  date: string;
  id: string;
  name: string;
  sortDate: number;
  status: string;
  tone: "green" | "yellow";
  value: string;
};
type DashboardNotification = {
  date: string;
  overdue: boolean;
  record: AppRecord;
  sortDate: number;
  title: string;
  value: string;
};

const dashboardCollections = [
  "adubacoes",
  "cheques",
  "colheitas",
  "combustivel",
  "manutencoes",
  "movimentacoes_financeiras",
  "tanques_combustivel",
  "veiculos"
];

const dayLabels = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function asNumber(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function asDate(value: unknown) {
  return parseDateValue(value);
}

function isWithinDays(value: unknown, days: number) {
  const date = asDate(value);
  if (!date) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const limit = new Date(now);
  limit.setDate(limit.getDate() + days);
  return date >= now && date <= limit;
}

function isOverdue(value: unknown) {
  const date = asDate(value);
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

function isToday(value: unknown) {
  const date = asDate(value);
  if (!date) return false;
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function isWithinPastDays(value: unknown, days: number) {
  const date = asDate(value);
  if (!date) return false;
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  return date >= start && date <= today;
}

function isCurrentMonth(value: unknown) {
  const date = asDate(value);
  if (!date) return false;
  const today = new Date();
  return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
}

function latestRecords(records: AppRecord[], dateField: string, limit = 5) {
  return [...records]
    .sort((left, right) => (asDate(right[dateField])?.getTime() ?? 0) - (asDate(left[dateField])?.getTime() ?? 0))
    .slice(0, limit);
}

function groupByNumber(records: AppRecord[], labelField: string, valueField: string, fallback: string) {
  const groups = new Map<string, number>();

  for (const record of records) {
    const label = String(record[labelField] ?? fallback).trim() || fallback;
    groups.set(label, (groups.get(label) ?? 0) + asNumber(record[valueField]));
  }

  return Array.from(groups, ([label, value]) => ({ label, value }))
    .sort((left, right) => right.value - left.value)
    .slice(0, 6);
}

function dateTimeValue(value: unknown) {
  return asDate(value)?.getTime() ?? Number.MAX_SAFE_INTEGER;
}

function buildWeeklyBars(records: AppRecord[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(today.getDate() - 6);
  const end = new Date(today);
  end.setDate(today.getDate() + 1);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date, value: 0 };
  });

  for (const record of records) {
    const recordDate = asDate(record.data_abastecimento);
    if (!recordDate || recordDate < start || recordDate >= end) continue;
    recordDate.setHours(0, 0, 0, 0);
    const day = days.find((item) => item.date.getTime() === recordDate.getTime());
    if (day) day.value += asNumber(record.litros);
  }

  return days.map((day) => {
    const label = dayLabels[day.date.getDay()];
    const dateLabel = formatDateValue(day.date);
    return {
      dateLabel,
      isToday: day.date.getTime() === today.getTime(),
      label,
      tooltip: `${label}, ${dateLabel}: ${day.value.toLocaleString("pt-BR")} L`,
      value: day.value
    };
  });
}

export function Dashboard({ allowedModules, onNavigate, onOpenRecord }: Props) {
  const [data, setData] = useState<DashboardData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      const allowedCollections = new Set(allowedModules.map((module) => module.collection).filter(Boolean));
      const uniqueCollections = dashboardCollections.filter((collection) => allowedCollections.has(collection));
      const entries = await Promise.all(
        uniqueCollections.map(async (collection) => [collection, await listRecords(collection, 200)] as const)
      );

      if (active) {
        setData(Object.fromEntries(entries));
        setLoading(false);
      }
    }

    load().catch(() => {
      if (active) { setLoading(false); setError("Não foi possível carregar o painel. Tente novamente."); }
    });

    return () => {
      active = false;
    };
  }, [allowedModules, attempt]);

  const summary = useMemo(() => {
    const adubacoes = data.adubacoes ?? [];
    const cheques = data.cheques ?? [];
    const colheitas = data.colheitas ?? [];
    const combustivel = data.combustivel ?? [];
    const financeiro = data.movimentacoes_financeiras ?? [];
    const manutencoes = data.manutencoes ?? [];
    const tanques = data.tanques_combustivel ?? [];
    const veiculos = data.veiculos ?? [];

    const gastosFinanceirosPagosMes = financeiro
      .filter(
        (item) =>
          item.tipo === "saida" &&
          item.status === "pago" &&
          isCurrentMonth(item.data_pagamento || item.data_lancamento)
      )
      .reduce((total, item) => total + asNumber(item.valor), 0);
    const chequesCompensadosMes = cheques
      .filter(
        (item) =>
          item.status === "compensado" &&
          isCurrentMonth(item.data_compensacao || item.data_vencimento)
      )
      .reduce((total, item) => total + asNumber(item.valor), 0);
    const gastosManutencoesMes = manutencoes
      .filter((item) => isCurrentMonth(item.data_manutencao))
      .reduce((total, item) => total + asNumber(item.custo_total), 0);
    const gastosPagosMes = gastosFinanceirosPagosMes + chequesCompensadosMes + gastosManutencoesMes;
    const pendente = financeiro
      .filter((item) => item.status === "pendente")
      .reduce((total, item) => total + asNumber(item.valor), 0);
    const sacas = colheitas.reduce((total, item) => total + asNumber(item.quantidade_sacas), 0);
    const litrosCafe = colheitas.reduce((total, item) => total + asNumber(item.quantidade_litros), 0);
    const consumoSemanal = combustivel
      .filter((item) => isWithinPastDays(item.data_abastecimento, 7))
      .reduce((total, item) => total + asNumber(item.litros), 0);
    const saldoTanques = tanques.reduce((total, item) => total + asNumber(item.saldo_atual_litros), 0);
    const capacidadeTanques = tanques.reduce((total, item) => total + asNumber(item.capacidade_litros), 0);
    const manutencoesMes = manutencoes.filter((item) => isWithinPastDays(item.data_manutencao, 30)).length;
    const manutencoesProximas = manutencoes.filter((item) => isWithinDays(item.proxima_manutencao, 30));
    const notifications: DashboardNotification[] = financeiro
      .filter(
        (item) =>
          item.tipo === "saida" &&
          item.status === "pendente" &&
          (isOverdue(item.data_vencimento_recebimento) || isToday(item.data_vencimento_recebimento))
      )
      .map((item) => ({
        date: formatDateValue(item.data_vencimento_recebimento) || "-",
        overdue: isOverdue(item.data_vencimento_recebimento),
        record: item,
        sortDate: dateTimeValue(item.data_vencimento_recebimento),
        title: String(item.descricao || "Conta pendente"),
        value: toCurrency(asNumber(item.valor))
      }))
      .sort((left, right) => left.sortDate - right.sortDate);
    const pendingRows: PendingRow[] = [
      ...financeiro
        .filter((item) => item.status === "pendente")
        .map((item) => ({
          date: formatDateValue(item.data_vencimento_recebimento) || "-",
          id: `financeiro-${String(item.id)}`,
          name: String(item.descricao || "Conta pendente"),
          sortDate: dateTimeValue(item.data_vencimento_recebimento),
          status: isOverdue(item.data_vencimento_recebimento) ? "Vencida" : "Pendente",
          tone: isOverdue(item.data_vencimento_recebimento) ? ("yellow" as const) : ("green" as const),
          value: toCurrency(asNumber(item.valor))
        })),
      ...cheques
        .filter((item) => item.status === "a_compensar")
        .map((item) => ({
          date: formatDateValue(item.data_vencimento) || "-",
          id: `cheque-${String(item.id)}`,
          name: `Cheque ${String(item.numero || item.banco || "").trim()}`.trim(),
          sortDate: dateTimeValue(item.data_vencimento),
          status: "A compensar",
          tone: "green" as const,
          value: toCurrency(asNumber(item.valor))
        })),
      ...manutencoesProximas.map((item) => ({
        date: formatDateValue(item.proxima_manutencao) || "-",
        id: `manutencao-${String(item.id)}`,
        name: String(item.oficina || item.descricao || "Manutenção"),
        sortDate: dateTimeValue(item.proxima_manutencao),
        status: "Próxima",
        tone: "green" as const,
        value: toCurrency(asNumber(item.custo_total))
      }))
    ].sort((left, right) => left.sortDate - right.sortDate);

    return {
      adubacoesMes: adubacoes.filter((item) => isWithinPastDays(item.data_aplicacao, 30)).length,
      chequesACompensar: cheques.filter((item) => item.status === "a_compensar").length,
      chequesCompensadosMes,
      consumoPorVeiculo: groupByNumber(
        combustivel.filter((item) => isWithinPastDays(item.data_abastecimento, 30)),
        "veiculo_id",
        "litros",
        "Veículo"
      ),
      consumoSemanal,
      gastosManutencoesMes,
      gastosPagosMes,
      litrosCafe,
      manutencoesMes,
      manutencoesProximas,
      manutencoesTotal: manutencoes.length,
      notifications,
      pendente,
      pendingRows,
      producaoPorFazenda: groupByNumber(colheitas, "fazenda", "quantidade_sacas", "Fazenda"),
      saldoTanques,
      capacidadeTanques,
      sacas,
      ultimasColheitas: latestRecords(colheitas, "data_colheita", 4),
      vencidas: financeiro.filter(
        (item) => item.status === "pendente" && isOverdue(item.data_vencimento_recebimento)
      ).length,
      veiculosAtivos: veiculos.filter((item) => item.status !== "inativo").length,
      weeklyBars: buildWeeklyBars(combustivel)
    };
  }, [data]);

  const allowedKeys = useMemo(() => new Set(allowedModules.map((module) => module.key)), [allowedModules]);
  if (loading) return <section className="farm-dashboard"><div className="farm-loading" role="status">Carregando painel…</div></section>;
  if (error) return <section className="farm-dashboard"><div className="farm-loading" role="alert"><p>{error}</p><button type="button" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</button></div></section>;
  return <FarmOverview data={summary} allowedKeys={allowedKeys} onNavigate={onNavigate} onOpenRecord={onOpenRecord} />;
}
