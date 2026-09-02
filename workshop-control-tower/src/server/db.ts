import "server-only";
import type { LaborLine, OrderStatus, ServiceOrder, ServiceType, Technician } from "@/lib/types";

export const TECHNICIANS: Technician[] = [
  { id: "t1", name: "Marcus Reed", specialty: "Engine & Transmission", color: "#166d90", available: true },
  { id: "t2", name: "Renee Clark", specialty: "Electrical", color: "#6d59b8", available: true },
  { id: "t3", name: "John Parker", specialty: "Suspension & Brakes", color: "#2585ab", available: true },
  { id: "t4", name: "Phil Dawson", specialty: "Body & Paint", color: "#b07714", available: true },
  { id: "t5", name: "Anna Lee", specialty: "Electronic Diagnostics", color: "#1a8763", available: true },
  { id: "t6", name: "Bruce Alvarez", specialty: "Scheduled Maintenance", color: "#c05243", available: false },
];

const SERVICE_TYPES: ServiceType[] = [
  "Preventive Maintenance",
  "Mechanical Repair",
  "Body & Paint",
  "Diagnostics",
  "Recall",
  "Warranty",
  "Scheduled Maintenance",
];

const FIRST_NAMES = [
  "Michael", "Jennifer", "David", "Ashley", "Christopher", "Amanda", "Brian",
  "Nicole", "Kevin", "Rachel", "Jason", "Megan", "Eric", "Laura",
];
const LAST_NAMES = [
  "Carter", "Brooks", "Miller", "Reed", "Hayes", "Foster", "Coleman",
  "Bennett", "Ramirez", "Turner", "Powell", "Fisher", "Wallace", "Sanders",
];

const MAKES_MODELS: [string, string][] = [
  ["Toyota", "Camry"],
  ["Toyota", "RAV4"],
  ["Honda", "Civic"],
  ["Honda", "CR-V"],
  ["Ford", "F-150"],
  ["Ford", "Explorer"],
  ["Chevrolet", "Silverado"],
  ["Chevrolet", "Equinox"],
  ["Jeep", "Grand Cherokee"],
  ["Nissan", "Rogue"],
];

const ADVISORS = ["Karen Mitchell", "Tom Bradley", "Denise Park"];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function pick<T>(arr: T[], rnd: () => number): T {
  return arr[Math.floor(rnd() * arr.length)];
}

function laborLinesFor(serviceType: ServiceType, rnd: () => number): LaborLine[] {
  const catalog: Record<ServiceType, string[]> = {
    "Preventive Maintenance": ["Oil and filter change", "Fluid level check", "Tire rotation"],
    "Mechanical Repair": ["Component replacement", "System repair", "Road test"],
    "Body & Paint": ["Panel repair", "Prep and paint", "Final polish"],
    "Diagnostics": ["Control module scan", "Reported fault analysis"],
    "Recall": ["Recall campaign service"],
    "Warranty": ["Warranty item inspection", "Part replacement"],
    "Scheduled Maintenance": ["Service checklist", "Scheduled item replacement"],
  };
  return catalog[serviceType].map((description, i) => ({
    id: `L${i}`,
    description,
    estimatedMinutes: 30 + Math.floor(rnd() * 90),
    actualMinutes: null,
  }));
}

function generateSeedOrders(): ServiceOrder[] {
  const rnd = seededRandom(42);
  const now = Date.now();
  const orders: ServiceOrder[] = [];

  const plan: Array<{
    status: OrderStatus;
    hoursAgo: number | null;
    estHours: number;
    tech: number | null;
    priority: "normal" | "urgent";
    payment: ServiceOrder["paymentStatus"];
    phone: string;
  }> = [
    { status: "scheduled", hoursAgo: null, estHours: 2, tech: null, priority: "normal", payment: "not_sent", phone: "(512) 555-0134" },
    { status: "scheduled", hoursAgo: null, estHours: 1.5, tech: null, priority: "normal", payment: "not_sent", phone: "(512) 555-0182" },
    { status: "checked_in", hoursAgo: 0.3, estHours: 1, tech: 4, priority: "normal", payment: "not_sent", phone: "(512) 555-0147" },
    { status: "diagnosis", hoursAgo: 1.2, estHours: 1.5, tech: 4, priority: "urgent", payment: "not_sent", phone: "(512) 555-0193" },
    { status: "diagnosis", hoursAgo: 0.6, estHours: 2, tech: 1, priority: "normal", payment: "not_sent", phone: "(512) 555-0126" },
    { status: "awaiting_approval", hoursAgo: 2.5, estHours: 3, tech: 0, priority: "normal", payment: "pending", phone: "(512) 555-0158" },
    { status: "in_repair", hoursAgo: 1.5, estHours: 3, tech: 0, priority: "normal", payment: "not_sent", phone: "(512) 555-0171" },
    { status: "in_repair", hoursAgo: 4.5, estHours: 4, tech: 3, priority: "urgent", payment: "not_sent", phone: "(512) 555-0119" },
    { status: "in_repair", hoursAgo: 0.8, estHours: 2.5, tech: 2, priority: "normal", payment: "not_sent", phone: "(512) 555-0165" },
    { status: "quality_check", hoursAgo: 3.2, estHours: 3, tech: 2, priority: "normal", payment: "pending", phone: "(512) 555-0140" },
    { status: "ready_for_pickup", hoursAgo: 5, estHours: 4, tech: 1, priority: "normal", payment: "paid", phone: "(512) 555-0188" },
    { status: "ready_for_pickup", hoursAgo: 6.5, estHours: 5, tech: 3, priority: "urgent", payment: "pending", phone: "(512) 555-0102" },
    { status: "delivered", hoursAgo: 26, estHours: 3, tech: 0, priority: "normal", payment: "paid", phone: "(512) 555-0177" },
    { status: "delivered", hoursAgo: 30, estHours: 2, tech: 4, priority: "normal", payment: "paid", phone: "(512) 555-0113" },
  ];

  plan.forEach((entry, i) => {
    const serviceType = pick(SERVICE_TYPES, rnd);
    const customerName = `${pick(FIRST_NAMES, rnd)} ${pick(LAST_NAMES, rnd)}`;
    const [make, model] = pick(MAKES_MODELS, rnd);
    const checkedInAt =
      entry.hoursAgo != null ? new Date(now - entry.hoursAgo * 3600_000).toISOString() : null;
    const estimatedMinutes = Math.round(entry.estHours * 60);
    const promisedAt = checkedInAt
      ? new Date(new Date(checkedInAt).getTime() + estimatedMinutes * 60_000).toISOString()
      : null;
    const completedAt =
      entry.status === "delivered" && checkedInAt
        ? new Date(new Date(checkedInAt).getTime() + (estimatedMinutes - 10) * 60_000).toISOString()
        : null;

    const history = checkedInAt
      ? [{ status: "checked_in" as const, at: checkedInAt, note: "Vehicle received at the service drive" }]
      : [
          {
            status: "scheduled" as const,
            at: new Date(now - 24 * 3600_000).toISOString(),
            note: "Repair order created in the DMS",
          },
        ];

    const plateLetters = Array.from({ length: 3 }, () =>
      String.fromCharCode(65 + Math.floor(rnd() * 26))
    ).join("");

    orders.push({
      id: `so-${i + 1}`,
      orderNumber: `RO-${10234 + i}`,
      dmsSourceId: `DMS-${100500 + i}`,
      customer: {
        name: customerName,
        phone: entry.phone,
        email: `${customerName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
      },
      vehicle: {
        year: 2019 + Math.floor(rnd() * 6),
        make,
        model,
        plate: `${plateLetters}-${Math.floor(rnd() * 9000 + 1000)}`,
        vin: `1HG${Math.floor(rnd() * 1_000_000_000)}`,
      },
      serviceType,
      priority: entry.priority,
      advisor: pick(ADVISORS, rnd),
      technicianId: entry.tech != null ? TECHNICIANS[entry.tech].id : null,
      status: entry.status,
      estimatedMinutes,
      checkedInAt,
      promisedAt,
      completedAt,
      laborLines: laborLinesFor(serviceType, rnd),
      totalAmount: Math.round((180 + rnd() * 1400) * 100) / 100,
      paymentStatus: entry.payment,
      rideRequestedAt: null,
      history,
    });
  });

  return orders;
}

interface Database {
  orders: ServiceOrder[];
  technicians: Technician[];
}

// Survives Next.js dev Fast Refresh (which re-evaluates modules) by pinning
// the store on the shared Node global instead of module scope.
const g = globalThis as unknown as { __workshopDb?: Database };

function createDatabase(): Database {
  return { orders: generateSeedOrders(), technicians: TECHNICIANS };
}

export function getDb(): Database {
  if (!g.__workshopDb) g.__workshopDb = createDatabase();
  return g.__workshopDb;
}

export function resetDb(): void {
  g.__workshopDb = createDatabase();
}
