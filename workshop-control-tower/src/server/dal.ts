import "server-only";
import { getDb, resetDb } from "./db";
import {
  CONNECTOR_CATALOG,
  getInstallState,
  saveConnector,
  saveDealership,
  settingsAreEditable,
  type ConnectorDefinition,
  type ConnectorState,
  type DealershipProfile,
} from "./config";
import { assertStaffSession, assertPortalSession } from "./session";
import { STATUS_FLOW, statusIndex } from "@/lib/status";
import type { CustomerOrderView, ServiceOrder, Technician } from "@/lib/types";

function toCustomerView(order: ServiceOrder): CustomerOrderView {
  return {
    orderNumber: order.orderNumber,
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
    checkedInAt: order.checkedInAt,
    promisedAt: order.promisedAt,
    totalAmount: order.totalAmount,
    paymentStatus: order.paymentStatus,
    rideRequestedAt: order.rideRequestedAt,
  };
}

function findOrder(id: string): ServiceOrder {
  const order = getDb().orders.find((o) => o.id === id);
  if (!order) throw new Error("Repair order not found.");
  return order;
}

function findOrderByNumber(orderNumber: string): ServiceOrder | undefined {
  const normalized = orderNumber.toUpperCase();
  return getDb().orders.find((o) => o.orderNumber.toUpperCase() === normalized);
}

/* ---------------------------------------------------------------------- */
/* Staff-facing (Control Tower)                                            */
/* ---------------------------------------------------------------------- */

export async function getTowerData(): Promise<{
  orders: ServiceOrder[];
  technicians: Technician[];
  dealershipName: string;
}> {
  await assertStaffSession();
  const db = getDb();
  return {
    orders: db.orders,
    technicians: db.technicians,
    dealershipName: getInstallState().dealership.name,
  };
}

export interface IntegrationsView {
  connectors: Array<ConnectorDefinition & { state: ConnectorState }>;
  dealership: DealershipProfile;
  editable: boolean;
}

export async function getIntegrations(): Promise<IntegrationsView> {
  await assertStaffSession();
  const install = getInstallState();
  return {
    connectors: CONNECTOR_CATALOG.map((definition) => ({
      ...definition,
      state:
        install.connectors.find((c) => c.id === definition.id) ??
        { id: definition.id, enabled: false, provider: null, keyLast4: null, connectedAt: null },
    })),
    dealership: install.dealership,
    editable: settingsAreEditable(),
  };
}

export async function connectIntegration(
  id: string,
  provider: string | null,
  apiKey: string | null
): Promise<void> {
  await assertStaffSession();
  saveConnector(id, provider, apiKey);
}

export async function updateDealershipProfile(profile: DealershipProfile): Promise<void> {
  await assertStaffSession();
  saveDealership(profile);
}

export async function advanceOrderStatus(orderId: string): Promise<ServiceOrder> {
  await assertStaffSession();
  const order = findOrder(orderId);
  const index = statusIndex(order.status);
  if (index >= STATUS_FLOW.length - 1) return order;

  const now = new Date().toISOString();
  order.status = STATUS_FLOW[index + 1].key;
  if (!order.checkedInAt) order.checkedInAt = now;
  if (!order.promisedAt) {
    order.promisedAt = new Date(Date.now() + order.estimatedMinutes * 60_000).toISOString();
  }
  if (order.status === "delivered") order.completedAt = now;
  order.history.push({ status: order.status, at: now });
  return order;
}

export async function assignTechnician(orderId: string, technicianId: string): Promise<ServiceOrder> {
  await assertStaffSession();
  const order = findOrder(orderId);
  const technician = getDb().technicians.find((t) => t.id === technicianId);
  if (!technician || !technician.available) throw new Error("That technician is unavailable.");
  order.technicianId = technicianId;
  return order;
}

export async function sendPaymentLink(orderId: string): Promise<ServiceOrder> {
  await assertStaffSession();
  const order = findOrder(orderId);
  order.paymentStatus = "pending";
  return order;
}

export async function confirmPaymentAsStaff(orderId: string): Promise<ServiceOrder> {
  await assertStaffSession();
  const order = findOrder(orderId);
  order.paymentStatus = "paid";
  return order;
}

export async function resetSampleData(): Promise<void> {
  await assertStaffSession();
  resetDb();
}

/* ---------------------------------------------------------------------- */
/* Customer-facing (Portal)                                                */
/* ---------------------------------------------------------------------- */

export function verifyCustomerLookup(orderNumber: string, phoneLast4: string): ServiceOrder | null {
  const order = findOrderByNumber(orderNumber);
  if (!order) return null;
  const digits = order.customer.phone.replace(/\D/g, "");
  if (!digits.endsWith(phoneLast4)) return null;
  return order;
}

export async function getCustomerOrder(orderNumber: string): Promise<CustomerOrderView> {
  await assertPortalSession(orderNumber);
  const order = findOrderByNumber(orderNumber);
  if (!order) throw new Error("Repair order not found.");
  return toCustomerView(order);
}

export async function payOrderAsCustomer(orderNumber: string): Promise<CustomerOrderView> {
  await assertPortalSession(orderNumber);
  const order = findOrderByNumber(orderNumber);
  if (!order) throw new Error("Repair order not found.");
  order.paymentStatus = "paid";
  return toCustomerView(order);
}

export async function requestRideAsCustomer(orderNumber: string): Promise<CustomerOrderView> {
  await assertPortalSession(orderNumber);
  const order = findOrderByNumber(orderNumber);
  if (!order) throw new Error("Repair order not found.");
  order.rideRequestedAt = new Date().toISOString();
  return toCustomerView(order);
}

/** Public: the portal shows the shop's name before anyone is verified. */
export function getPublicDealershipName(): string {
  return getInstallState().dealership.name;
}
