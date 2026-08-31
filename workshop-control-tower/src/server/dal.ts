import "server-only";
import { getDb, resetDb } from "./db";
import { assertEmployeeSession, assertPortalSession } from "./session";
import { STATUS_FLOW, statusIndex } from "@/lib/status";
import type { ConnectorStatus, CustomerOrderView, ServiceOrder, Technician } from "@/lib/types";

function toCustomerView(order: ServiceOrder): CustomerOrderView {
  return {
    roNumber: order.roNumber,
    vehicle: {
      year: order.vehicle.year,
      make: order.vehicle.make,
      model: order.vehicle.model,
      plate: order.vehicle.plate,
      vinLast4: order.vehicle.vin.slice(-4),
    },
    serviceType: order.serviceType,
    advisor: order.advisor,
    status: order.status,
    estimatedMinutes: order.estimatedMinutes,
    checkInAt: order.checkInAt,
    promisedAt: order.promisedAt,
    totalAmount: order.totalAmount,
    paymentStatus: order.paymentStatus,
    rideRequestedAt: order.rideRequestedAt,
  };
}

function findOrder(id: string): ServiceOrder {
  const order = getDb().orders.find((o) => o.id === id);
  if (!order) throw new Error("Ordem de serviço não encontrada.");
  return order;
}

function findOrderByRo(ro: string): ServiceOrder | undefined {
  const normalized = ro.toUpperCase();
  return getDb().orders.find((o) => o.roNumber.toUpperCase() === normalized);
}

/* ---------------------------------------------------------------------- */
/* Employee-facing (Control Tower)                                        */
/* ---------------------------------------------------------------------- */

export async function getTowerData(): Promise<{
  orders: ServiceOrder[];
  technicians: Technician[];
}> {
  await assertEmployeeSession();
  const db = getDb();
  return { orders: db.orders, technicians: db.technicians };
}

export async function getConnectors(): Promise<ConnectorStatus[]> {
  await assertEmployeeSession();
  return getDb().connectors;
}

export async function advanceOrderStatus(orderId: string): Promise<ServiceOrder> {
  await assertEmployeeSession();
  const order = findOrder(orderId);
  const idx = statusIndex(order.status);
  if (idx >= STATUS_FLOW.length - 1) return order;

  const now = new Date().toISOString();
  order.status = STATUS_FLOW[idx + 1].key;
  if (!order.checkInAt) order.checkInAt = now;
  if (!order.promisedAt) {
    order.promisedAt = new Date(Date.now() + order.estimatedMinutes * 60_000).toISOString();
  }
  if (order.status === "delivered") order.completedAt = now;
  order.history.push({ status: order.status, at: now });
  return order;
}

export async function assignTechnician(orderId: string, technicianId: string): Promise<ServiceOrder> {
  await assertEmployeeSession();
  const order = findOrder(orderId);
  const technician = getDb().technicians.find((t) => t.id === technicianId);
  if (!technician || !technician.active) throw new Error("Técnico inválido ou indisponível.");
  order.technicianId = technicianId;
  return order;
}

export async function sendPaymentLink(orderId: string): Promise<ServiceOrder> {
  await assertEmployeeSession();
  const order = findOrder(orderId);
  order.paymentStatus = "pending";
  return order;
}

export async function confirmPaymentAsStaff(orderId: string): Promise<ServiceOrder> {
  await assertEmployeeSession();
  const order = findOrder(orderId);
  order.paymentStatus = "paid";
  return order;
}

export async function resetDemoData(): Promise<void> {
  await assertEmployeeSession();
  resetDb();
}

/* ---------------------------------------------------------------------- */
/* Customer-facing (Portal)                                               */
/* ---------------------------------------------------------------------- */

export function verifyCustomerLookup(ro: string, phoneLast4: string): ServiceOrder | null {
  const order = findOrderByRo(ro);
  if (!order) return null;
  const digits = order.customer.phone.replace(/\D/g, "");
  if (!digits.endsWith(phoneLast4)) return null;
  return order;
}

export async function getCustomerOrder(ro: string): Promise<CustomerOrderView> {
  await assertPortalSession(ro);
  const order = findOrderByRo(ro);
  if (!order) throw new Error("Ordem de serviço não encontrada.");
  return toCustomerView(order);
}

export async function payOrderAsCustomer(ro: string): Promise<CustomerOrderView> {
  await assertPortalSession(ro);
  const order = findOrderByRo(ro);
  if (!order) throw new Error("Ordem de serviço não encontrada.");
  order.paymentStatus = "paid";
  return toCustomerView(order);
}

export async function requestRideAsCustomer(ro: string): Promise<CustomerOrderView> {
  await assertPortalSession(ro);
  const order = findOrderByRo(ro);
  if (!order) throw new Error("Ordem de serviço não encontrada.");
  order.rideRequestedAt = new Date().toISOString();
  return toCustomerView(order);
}
