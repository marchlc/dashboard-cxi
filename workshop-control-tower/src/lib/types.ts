export type ServiceType =
  | "Preventive Maintenance"
  | "Mechanical Repair"
  | "Body & Paint"
  | "Diagnostics"
  | "Recall"
  | "Warranty"
  | "Scheduled Maintenance";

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
  available: boolean;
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
  orderNumber: string;
  dmsSourceId: string;
  customer: Customer;
  vehicle: Vehicle;
  serviceType: ServiceType;
  priority: Priority;
  advisor: string;
  technicianId: string | null;
  status: OrderStatus;
  estimatedMinutes: number;
  checkedInAt: string | null;
  promisedAt: string | null;
  completedAt: string | null;
  laborLines: LaborLine[];
  totalAmount: number;
  paymentStatus: PaymentStatus;
  rideRequestedAt: string | null;
  history: StatusEvent[];
}

/**
 * What a customer is allowed to see for their own repair order — deliberately
 * a subset of ServiceOrder (no DMS ids, no full VIN, no other customers' data,
 * no internal notes or history).
 */
export interface CustomerOrderView {
  orderNumber: string;
  vehicle: {
    year: number;
    make: string;
    model: string;
    plate: string;
    vinLast4: string;
  };
  serviceType: ServiceType;
  advisor: string;
  status: OrderStatus;
  estimatedMinutes: number;
  checkedInAt: string | null;
  promisedAt: string | null;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  rideRequestedAt: string | null;
}
