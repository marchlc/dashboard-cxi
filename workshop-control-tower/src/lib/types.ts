export type ServiceType =
  | "Manutenção Preventiva"
  | "Reparo Mecânico"
  | "Funilaria e Pintura"
  | "Diagnóstico"
  | "Recall"
  | "Garantia"
  | "Revisão Programada";

export type OrderStatus =
  | "scheduled"
  | "checked_in"
  | "diagnosis"
  | "awaiting_approval"
  | "in_repair"
  | "quality_check"
  | "ready_for_pickup"
  | "delivered";

export type Priority = "normal" | "urgent";

export type PaymentStatus = "not_sent" | "pending" | "paid";

export interface StatusEvent {
  status: OrderStatus;
  at: string; // ISO timestamp
  note?: string;
}

export interface LaborLine {
  id: string;
  description: string;
  estimatedMinutes: number;
  actualMinutes: number | null;
}

export interface Technician {
  id: string;
  name: string;
  specialty: string;
  color: string;
  active: boolean;
}

export interface Customer {
  name: string;
  phone: string;
  email: string;
}

export interface Vehicle {
  year: number;
  make: string;
  model: string;
  plate: string;
  vin: string;
}

export interface ServiceOrder {
  id: string;
  roNumber: string;
  dmsSourceId: string;
  customer: Customer;
  vehicle: Vehicle;
  serviceType: ServiceType;
  priority: Priority;
  advisor: string;
  technicianId: string | null;
  status: OrderStatus;
  estimatedMinutes: number;
  checkInAt: string | null;
  promisedAt: string | null;
  completedAt: string | null;
  laborLines: LaborLine[];
  totalAmount: number;
  paymentStatus: PaymentStatus;
  rideRequestedAt: string | null;
  history: StatusEvent[];
}

export interface ConnectorStatus {
  id: string;
  name: string;
  category: "DMS" | "Pagamento" | "Mobilidade" | "Peças";
  connected: boolean;
  lastSync: string;
  detail: string;
}
