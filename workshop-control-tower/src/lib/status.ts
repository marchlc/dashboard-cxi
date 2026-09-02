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
    label: "Scheduled",
    customerLabel: "Scheduled",
    description: "Repair order created — the vehicle has not arrived yet.",
  },
  {
    key: "checked_in",
    label: "Checked In",
    customerLabel: "Vehicle received",
    description: "Vehicle received at the service drive.",
  },
  {
    key: "diagnosis",
    label: "Diagnosis",
    customerLabel: "In diagnosis",
    description: "A technician is inspecting the vehicle.",
  },
  {
    key: "awaiting_approval",
    label: "Awaiting Approval",
    customerLabel: "Waiting for your approval",
    description: "Estimate sent — waiting for the customer to approve.",
  },
  {
    key: "in_repair",
    label: "In Repair",
    customerLabel: "In repair",
    description: "Work is underway in the shop.",
  },
  {
    key: "quality_check",
    label: "Quality Check",
    customerLabel: "Quality check",
    description: "Final inspection before handover.",
  },
  {
    key: "ready_for_pickup",
    label: "Ready for Pickup",
    customerLabel: "Ready for pickup",
    description: "The vehicle is ready and waiting for the customer.",
  },
  {
    key: "delivered",
    label: "Delivered",
    customerLabel: "Delivered",
    description: "Vehicle handed back to the customer — repair order closed.",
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
