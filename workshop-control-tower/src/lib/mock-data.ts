import type {
  ConnectorStatus,
  LaborLine,
  ServiceOrder,
  ServiceType,
  Technician,
} from "./types";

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
    return {
      id: `L${i}`,
      description,
      estimatedMinutes: est,
      actualMinutes: null,
    };
  });
}

export function generateSeedOrders(): ServiceOrder[] {
  const rnd = seededRandom(42);
  const now = Date.now();
  const orders: ServiceOrder[] = [];

  // Each tuple: [status, hoursAgoCheckedIn, hoursEstimateTotal, technicianIndex or null, paymentStatus]
  const plan: Array<{
    status: ServiceOrder["status"];
    hoursAgo: number | null;
    estHours: number;
    tech: number | null;
    priority: "normal" | "urgent";
    payment: ServiceOrder["paymentStatus"];
  }> = [
    { status: "scheduled", hoursAgo: null, estHours: 2, tech: null, priority: "normal", payment: "not_sent" },
    { status: "scheduled", hoursAgo: null, estHours: 1.5, tech: null, priority: "normal", payment: "not_sent" },
    { status: "checked_in", hoursAgo: 0.3, estHours: 1, tech: 4, priority: "normal", payment: "not_sent" },
    { status: "diagnosis", hoursAgo: 1.2, estHours: 1.5, tech: 4, priority: "urgent", payment: "not_sent" },
    { status: "diagnosis", hoursAgo: 0.6, estHours: 2, tech: 1, priority: "normal", payment: "not_sent" },
    { status: "awaiting_approval", hoursAgo: 2.5, estHours: 3, tech: 0, priority: "normal", payment: "pending" },
    { status: "in_repair", hoursAgo: 1.5, estHours: 3, tech: 0, priority: "normal", payment: "not_sent" },
    { status: "in_repair", hoursAgo: 4.5, estHours: 4, tech: 3, priority: "urgent", payment: "not_sent" },
    { status: "in_repair", hoursAgo: 0.8, estHours: 2.5, tech: 2, priority: "normal", payment: "not_sent" },
    { status: "quality_check", hoursAgo: 3.2, estHours: 3, tech: 2, priority: "normal", payment: "pending" },
    { status: "ready_for_pickup", hoursAgo: 5, estHours: 4, tech: 1, priority: "normal", payment: "paid" },
    { status: "ready_for_pickup", hoursAgo: 6.5, estHours: 5, tech: 3, priority: "urgent", payment: "pending" },
    { status: "delivered", hoursAgo: 26, estHours: 3, tech: 0, priority: "normal", payment: "paid" },
    { status: "delivered", hoursAgo: 30, estHours: 2, tech: 4, priority: "normal", payment: "paid" },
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
        phone: `(11) 9${String(80000000 + Math.floor(rnd() * 9999999)).slice(0, 8)}`,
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

export function generateConnectors(): ConnectorStatus[] {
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
