import type { OrderStatus } from "./types";

export interface StatusStep {
  key: OrderStatus;
  label: string;
  customerLabel: string;
  description: string;
}

export const STATUS_FLOW: StatusStep[] = [
  {
    key: "scheduled",
    label: "Agendado",
    customerLabel: "Agendado",
    description: "Ordem de serviço criada, veículo ainda não chegou.",
  },
  {
    key: "checked_in",
    label: "Check-in",
    customerLabel: "Veículo recebido",
    description: "Veículo recebido na recepção de serviços.",
  },
  {
    key: "diagnosis",
    label: "Diagnóstico",
    customerLabel: "Em diagnóstico",
    description: "Técnico está avaliando o veículo.",
  },
  {
    key: "awaiting_approval",
    label: "Aguard. Aprovação",
    customerLabel: "Aguardando sua aprovação",
    description: "Orçamento enviado, aguardando aprovação do cliente.",
  },
  {
    key: "in_repair",
    label: "Em Reparo",
    customerLabel: "Em reparo",
    description: "Serviço em execução na oficina.",
  },
  {
    key: "quality_check",
    label: "Controle de Qualidade",
    customerLabel: "Controle de qualidade",
    description: "Inspeção final antes da entrega.",
  },
  {
    key: "ready_for_pickup",
    label: "Pronto p/ Retirada",
    customerLabel: "Pronto para retirada",
    description: "Veículo pronto, aguardando retirada do cliente.",
  },
  {
    key: "delivered",
    label: "Entregue",
    customerLabel: "Entregue",
    description: "Veículo entregue ao cliente. OS encerrada.",
  },
];

export function statusIndex(status: OrderStatus): number {
  return STATUS_FLOW.findIndex((s) => s.key === status);
}

export function statusLabel(status: OrderStatus): string {
  return STATUS_FLOW.find((s) => s.key === status)?.label ?? status;
}

export function customerStatusLabel(status: OrderStatus): string {
  return STATUS_FLOW.find((s) => s.key === status)?.customerLabel ?? status;
}
