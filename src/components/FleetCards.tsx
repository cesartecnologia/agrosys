"use client";

import { ArrowUpRight, CalendarDays, Car, History, Tractor, Truck, Wrench } from "lucide-react";
import { formatChoiceLabel, formatDateValue, toCurrency } from "@/lib/format";
import type { AppRecord } from "@/types/domain";
import { SensitiveValue } from "@/components/PreferencesProvider";

type Props = {
  records: AppRecord[];
  maintenance?: boolean;
  displayVehicle: (value: unknown) => string;
  onOpen: (record: AppRecord) => void;
};

export function FleetCards({ records, maintenance = false, displayVehicle, onOpen }: Props) {
  return (
    <div className="fleet-card-grid">
      {records.map((record) => {
        const type = String(record.tipo ?? "");
        const Icon = maintenance ? Wrench : type === "trator" ? Tractor : type.startsWith("caminh") ? Truck : Car;
        const title = maintenance
          ? displayVehicle(record.veiculo_id)
          : [record.marca, record.modelo].filter(Boolean).join(" ") || "Veículo";
        const badge = maintenance ? formatChoiceLabel(type) : formatChoiceLabel(record.status);
        return (
          <button
            className={`fleet-card ${maintenance ? `service-card service-${type}` : `asset-card asset-${type.replace(/[^a-z]/g, "")} ${record.status === "inativo" ? "asset-inactive" : ""}`}`}
            key={record.id}
            type="button"
            onClick={() => onOpen(record)}
            aria-label={`${maintenance ? "Ver manutenção de" : "Ver histórico de manutenção de"} ${title}`}
          >
            <span className="fleet-card-heading">
              <span className="fleet-card-icon"><Icon size={23} aria-hidden="true" /></span>
              <span className={`fleet-badge ${record.status === "inativo" ? "neutral" : type === "corretiva" ? "amber" : ""}`}>{badge}</span>
            </span>
            <span className="fleet-card-identity">
              {!maintenance && <span className="fleet-card-type">{formatChoiceLabel(type)}</span>}
              <strong>{title}</strong>
              <span className={maintenance ? "fleet-description" : "fleet-plate"}>
                {String(maintenance ? record.descricao ?? "Serviço registrado" : record.placa ?? "Sem identificador")}
              </span>
            </span>
            <span className="fleet-card-footer">
              {maintenance ? (
                <><span><CalendarDays size={15} aria-hidden="true" />{formatDateValue(record.data_manutencao) || "Sem data"}</span><strong><SensitiveValue>{toCurrency(Number(record.custo_total) || 0)}</SensitiveValue></strong></>
              ) : (
                <><span><History size={15} aria-hidden="true" />Histórico de manutenção</span><ArrowUpRight size={17} aria-hidden="true" /></>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
