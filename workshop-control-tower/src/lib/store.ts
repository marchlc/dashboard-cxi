"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { generateConnectors, generateSeedOrders, TECHNICIANS } from "./mock-data";
import { STATUS_FLOW, statusIndex } from "./status";
import type { ConnectorStatus, OrderStatus, ServiceOrder, Technician } from "./types";

interface WorkshopState {
  orders: ServiceOrder[];
  technicians: Technician[];
  connectors: ConnectorStatus[];
  advanceStatus: (orderId: string, note?: string) => void;
  setStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  assignTechnician: (orderId: string, technicianId: string) => void;
  requestPayment: (orderId: string) => void;
  markPaid: (orderId: string) => void;
  requestRide: (orderId: string) => void;
  resetDemo: () => void;
}

export const useWorkshopStore = create<WorkshopState>()(
  persist(
    (set, get) => ({
      orders: generateSeedOrders(),
      technicians: TECHNICIANS,
      connectors: generateConnectors(),

      advanceStatus: (orderId, note) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return;
        const idx = statusIndex(order.status);
        if (idx >= STATUS_FLOW.length - 1) return;
        const next = STATUS_FLOW[idx + 1].key;
        get().setStatus(orderId, next, note);
      },

      setStatus: (orderId, status, note) =>
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.id !== orderId) return o;
            const now = new Date().toISOString();
            const wasScheduled = o.status === "scheduled";
            return {
              ...o,
              status,
              checkInAt: o.checkInAt ?? (status !== "scheduled" ? now : null),
              promisedAt:
                o.promisedAt ??
                (wasScheduled
                  ? new Date(Date.now() + o.estimatedMinutes * 60_000).toISOString()
                  : o.promisedAt),
              completedAt: status === "delivered" ? now : o.completedAt,
              history: [...o.history, { status, at: now, note }],
            };
          }),
        })),

      assignTechnician: (orderId, technicianId) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, technicianId } : o
          ),
        })),

      requestPayment: (orderId) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, paymentStatus: "pending" } : o
          ),
        })),

      markPaid: (orderId) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, paymentStatus: "paid" } : o
          ),
        })),

      requestRide: (orderId) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, rideRequestedAt: new Date().toISOString() } : o
          ),
        })),

      resetDemo: () =>
        set({
          orders: generateSeedOrders(),
          technicians: TECHNICIANS,
          connectors: generateConnectors(),
        }),
    }),
    { name: "workshop-control-tower-store" }
  )
);
