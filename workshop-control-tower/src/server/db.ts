import "server-only";
import { hashPassword } from "./crypto";
import type {
  ConnectorStatus,
  LaborLine,
  OrderStatus,
  ServiceOrder,
  ServiceType,
  Technician,
} from "@/lib/types";

export const TECHNICIANS: Technician[] = [
  { id: "t1", name: "Marcos Silva", specialty: "Motor e Câmbio", color: "#2563eb", active: true },
  { id: "t2", name: "Renata Costa", specialty: "Elétrica", color: "#7c3aed", active: true },
  { id: "t3", name: "João Pereira", specialty: "Suspensão e Freios", color: "#0891b2", active: true },
  { id: "t4", name: "Felipe Souza", specialty: "Funilaria e Pintura", color: "#d97706", active: true },
  { id: "t5", name: "Ana Lima", specialty: "Diagnóstico Eletrônico", color: "#059669", active: true },
  { id: "t6", name: "Bruno Alves", specialty: "Revisão Programada", color: "#dc2626", active: false },
];

const SERVICE_TYPES: ServiceType[] = [
  "Manutenção Preventiva",
  "Reparo Mecânico",
  "Funilaria e Pintura",
  "Diagnóstico",
  "Recall",
  "Garantia",
  "Revisão Programada",
];

const FIRST_NAMES = [
  "Carlos", "Fernanda", "Juliana", "Ricardo", "Patrícia", "André", "Camila",
  "Eduardo", "Beatriz", "Rodrigo", "Larissa", "Thiago", "Vanessa", "Gustavo",
];
const LAST_NAMES = [
  "Almeida", "Santos", "Oliveira", "Rodrigues", "Ferreira", "Barbosa", "Melo",
  "Cardoso", "Teixeira", "Moreira", "Nunes", "Ribeiro", "Castro", "Pinto",
];

const MAKES_MODELS: [string, string][] = [
  ["Toyota", "Corolla"],
  ["Toyota", "Hilux"],
  ["Honda", "Civic"],
  ["Honda", "HR-V"],
  ["Chevrolet", "Onix"],
  ["Volkswagen", "T-Cross"],
  ["Jeep", "Compass"],
  ["Hyundai", "HB20"],
  ["Ford", "Ranger"],
  ["Fiat", "Pulse"],
];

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
    "Manutenção Preventiva": ["Troca de óleo e filtro", "Verificação de fluidos", "Rodízio de pneus"],
    "Reparo Mecânico": ["Substituição de componente", "Reparo no sistema", "Teste de rodagem"],
    "Funilaria e Pintura": ["Reparo de lataria", "Preparação e pintura", "Polimento final"],
    "Diagnóstico": ["Leitura de central eletrônica", "Análise de falha reportada"],
    "Recall": ["Aplicação de campanha de recall"],
    "Garantia": ["Inspeção de item em garantia", "Substituição de peça"],
    "Revisão Programada": ["Checklist de revisão", "Troca de itens programados"],
  };
  return catalog[serviceType].map((description, i) => {
    const est = 30 + Math.floor(rnd() * 90);
    return { id: `L${i}`, description, estimatedMinutes: est, actualMinutes: null };
  });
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
    { status: "scheduled", hoursAgo: null, estHours: 2, tech: null, priority: "normal", payment: "not_sent", phone: "11976650234" },
    { status: "scheduled", hoursAgo: null, estHours: 1.5, tech: null, priority: "normal", payment: "not_sent", phone: "11988120235" },
    { status: "checked_in", hoursAgo: 0.3, estHours: 1, tech: 4, priority: "normal", payment: "not_sent", phone: "11991230236" },
    { status: "diagnosis", hoursAgo: 1.2, estHours: 1.5, tech: 4, priority: "urgent", payment: "not_sent", phone: "11994560237" },
    { status: "diagnosis", hoursAgo: 0.6, estHours: 2, tech: 1, priority: "normal", payment: "not_sent", phone: "11997890238" },
    { status: "awaiting_approval", hoursAgo: 2.5, estHours: 3, tech: 0, priority: "normal", payment: "pending", phone: "11982340239" },
    { status: "in_repair", hoursAgo: 1.5, estHours: 3, tech: 0, priority: "normal", payment: "not_sent", phone: "11985670240" },
    { status: "in_repair", hoursAgo: 4.5, estHours: 4, tech: 3, priority: "urgent", payment: "not_sent", phone: "11988900241" },
    { status: "in_repair", hoursAgo: 0.8, estHours: 2.5, tech: 2, priority: "normal", payment: "not_sent", phone: "11991120242" },
    { status: "quality_check", hoursAgo: 3.2, estHours: 3, tech: 2, priority: "normal", payment: "pending", phone: "11994340243" },
    { status: "ready_for_pickup", hoursAgo: 5, estHours: 4, tech: 1, priority: "normal", payment: "paid", phone: "11997560244" },
    { status: "ready_for_pickup", hoursAgo: 6.5, estHours: 5, tech: 3, priority: "urgent", payment: "pending", phone: "11982780245" },
    { status: "delivered", hoursAgo: 26, estHours: 3, tech: 0, priority: "normal", payment: "paid", phone: "11985990246" },
    { status: "delivered", hoursAgo: 30, estHours: 2, tech: 4, priority: "normal", payment: "paid", phone: "11988210247" },
  ];

  plan.forEach((p, i) => {
    const serviceType = pick(SERVICE_TYPES, rnd);
    const customerName = `${pick(FIRST_NAMES, rnd)} ${pick(LAST_NAMES, rnd)}`;
    const [make, model] = pick(MAKES_MODELS, rnd);
    const checkInAt = p.hoursAgo != null ? new Date(now - p.hoursAgo * 3600_000).toISOString() : null;
    const estimatedMinutes = Math.round(p.estHours * 60);
    const promisedAt = checkInAt
      ? new Date(new Date(checkInAt).getTime() + estimatedMinutes * 60_000).toISOString()
      : null;
    const completedAt = p.status === "delivered" && checkInAt
      ? new Date(new Date(checkInAt).getTime() + (estimatedMinutes - 10) * 60_000).toISOString()
      : null;

    const history = checkInAt
      ? [{ status: "checked_in" as const, at: checkInAt, note: "Veículo recebido na recepção" }]
      : [{ status: "scheduled" as const, at: new Date(now - 24 * 3600_000).toISOString(), note: "OS criada via DMS" }];

    orders.push({
      id: `so-${i + 1}`,
      roNumber: `RO-${10234 + i}`,
      dmsSourceId: `DMS-${100500 + i}`,
      customer: {
        name: customerName,
        phone: `(11) 9${p.phone.slice(3)}`,
        email: `${customerName.toLowerCase().replace(/\s+/g, ".")}@email.com`,
      },
      vehicle: {
        year: 2019 + Math.floor(rnd() * 6),
        make,
        model,
        plate: `${String.fromCharCode(65 + Math.floor(rnd() * 26))}${String.fromCharCode(65 + Math.floor(rnd() * 26))}${String.fromCharCode(65 + Math.floor(rnd() * 26))}-${Math.floor(rnd() * 9000 + 1000)}`,
        vin: `9BW${Math.floor(rnd() * 1_000_000_000)}`,
      },
      serviceType,
      priority: p.priority,
      advisor: pick(["Camila Reis", "Diego Nogueira", "Sabrina Duarte"], rnd),
      technicianId: p.tech != null ? TECHNICIANS[p.tech].id : null,
      status: p.status,
      estimatedMinutes,
      checkInAt,
      promisedAt,
      completedAt,
      laborLines: laborLinesFor(serviceType, rnd),
      totalAmount: Math.round((300 + rnd() * 2200) * 100) / 100,
      paymentStatus: p.payment,
      rideRequestedAt: null,
      history,
    });
  });

  return orders;
}

function generateConnectors(): ConnectorStatus[] {
  const now = new Date().toISOString();
  return [
    {
      id: "dms",
      name: "DMS — Tekion / CDK / Reynolds & Reynolds",
      category: "DMS",
      connected: true,
      lastSync: now,
      detail: "Sincronização de OS, clientes e veículos a cada 60s.",
    },
    {
      id: "payment",
      name: "Gateway de Pagamento (Stripe / Pix)",
      category: "Pagamento",
      connected: true,
      lastSync: now,
      detail: "Cobrança online e link de pagamento por OS.",
    },
    {
      id: "rideshare",
      name: "Uber for Business",
      category: "Mobilidade",
      connected: true,
      lastSync: now,
      detail: "Solicitação de corrida para clientes aguardando o veículo.",
    },
    {
      id: "parts",
      name: "Catálogo de Peças / Fornecedores",
      category: "Peças",
      connected: false,
      lastSync: now,
      detail: "Disponível para integração — não conectado neste piloto.",
    },
  ];
}

interface EmployeeUser {
  email: string;
  salt: Buffer;
  hash: Buffer;
}

function seedEmployee(): EmployeeUser {
  const email = process.env.AUTH_EMAIL?.toLowerCase().trim() || "gerente@oficina.demo";
  const password = process.env.AUTH_PASSWORD || "TorreControle#2026";
  if (!process.env.AUTH_PASSWORD && process.env.NODE_ENV === "production") {
    console.warn(
      "[auth] AUTH_PASSWORD not set — using the default demo password. Set AUTH_EMAIL/AUTH_PASSWORD before a real pitch."
    );
  }
  const { salt, hash } = hashPassword(password);
  return { email, salt, hash };
}

interface Db {
  orders: ServiceOrder[];
  technicians: Technician[];
  connectors: ConnectorStatus[];
  employee: EmployeeUser;
}

// Survives Next.js dev Fast Refresh (which re-evaluates modules) by pinning
// the store on the shared Node global instead of module scope.
const g = globalThis as unknown as { __workshopDb?: Db };

function createDb(): Db {
  return {
    orders: generateSeedOrders(),
    technicians: TECHNICIANS,
    connectors: generateConnectors(),
    employee: seedEmployee(),
  };
}

export function getDb(): Db {
  if (!g.__workshopDb) g.__workshopDb = createDb();
  return g.__workshopDb;
}

export function resetDb(): void {
  g.__workshopDb = createDb();
}
