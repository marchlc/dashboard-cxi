import { normalizeText } from "./textUtils";

export const FIELD_SYNONYMS: Record<string, string[]> = {
  // --- deals / pipeline ---
  deal_id: ["deal id", "opportunity id", "id do negocio", "id da oportunidade", "deal number", "opp id"],
  deal_name: ["deal name", "opportunity name", "nome do negocio", "negocio", "opportunity"],
  stage: ["stage", "deal stage", "sales stage", "etapa", "fase", "estagio", "funil", "pipeline stage"],
  amount: ["amount", "deal value", "deal amount", "value", "valor", "valor do negocio",
    "contract value", "valor do contrato", "total value", "deal size"],
  created_date: ["created date", "create date", "creation date", "data de criacao",
    "data criacao", "opened date", "deal created date", "data de abertura"],
  close_date: ["close date", "closed date", "data de fechamento", "data fechamento",
    "expected close date", "actual close date", "data de encerramento"],
  status: ["status", "deal status", "stage status", "resultado", "situacao"],
  is_won: ["won", "is won", "ganho", "fechado ganho", "closed won", "deal won"],
  is_lost: ["lost", "is lost", "perdido", "fechado perdido", "closed lost", "deal lost"],
  owner: ["owner", "sales rep", "rep", "vendedor", "responsavel", "account executive",
    "ae", "consultant", "sales consultant", "closer", "salesperson"],
  forecast_amount: ["forecast", "forecast amount", "previsto", "valor previsto", "forecasted amount"],
  quota: ["quota", "meta", "target", "goal", "sales quota", "meta individual", "meta de vendas"],
  // --- customers / recurring revenue ---
  customer_id: ["customer id", "account id", "id do cliente", "cliente id", "client id"],
  customer_name: ["customer", "customer name", "account", "cliente", "conta", "company", "empresa"],
  period: ["period", "month", "mes", "reference month", "data", "date", "snapshot date", "competencia"],
  mrr: ["mrr", "monthly recurring revenue", "receita recorrente mensal"],
  arr: ["arr", "annual recurring revenue", "receita recorrente anual"],
  contract_start: ["contract start", "start date", "data de inicio", "inicio do contrato",
    "customer since", "signup date"],
  contract_end: ["contract end", "end date", "renewal date", "data de termino",
    "data de renovacao", "fim do contrato"],
  churn_date: ["churn date", "cancel date", "cancellation date", "data de cancelamento", "data de churn"],
  churned: ["churned", "cancelled", "canceled", "churn", "cancelado", "is churned"],
  expansion: ["expansion", "upsell", "expansao", "upgrade", "expansion mrr", "expansion revenue"],
  contraction: ["contraction", "downgrade", "downsell", "reducao", "contraction mrr"],
  new_mrr: ["new mrr", "new business mrr", "mrr novo"],
  marketing_spend: ["marketing spend", "marketing cost", "gasto marketing",
    "investimento marketing", "marketing investment"],
  sales_spend: ["sales spend", "sales cost", "gasto vendas", "investimento vendas",
    "sales investment", "sales marketing spend", "sales and marketing spend",
    "s m spend", "sm spend"],
  segment: ["segment", "segmento", "plan", "plano", "tier"],
  new_customer: ["new customer", "novo cliente", "is new", "new logo", "new business"],
  gross_margin: ["gross margin", "margem bruta", "margin", "margem"],
  purchase_count: ["orders", "purchases", "pedidos", "compras", "transactions", "num orders",
    "numero de pedidos", "order count"],
  health_score: ["health score", "score de saude", "customer health", "csat", "nps"],
  last_activity_date: ["last activity", "last activity date", "ultima atividade", "last login",
    "last order date", "ultima compra", "data da ultima compra"],
};

export const DEAL_FIELD_HINTS = new Set([
  "stage", "amount", "close_date", "created_date", "status", "is_won", "is_lost", "owner",
]);
export const REVENUE_FIELD_HINTS = new Set([
  "mrr", "arr", "customer_id", "customer_name", "churned", "churn_date", "contract_start",
]);

function scoreMatch(colNorm: string, synNorm: string): number {
  if (colNorm === synNorm) return 100;
  if (colNorm.startsWith(synNorm) || colNorm.endsWith(synNorm)) return 80;
  if (colNorm.includes(synNorm)) return 60;
  const colTokens = new Set(colNorm.split(" "));
  const synTokens = synNorm.split(" ");
  if (synTokens.length > 0 && synTokens.every((t) => colTokens.has(t))) return 55;
  return 0;
}

/** Guess which column corresponds to each canonical field. A column can
 * only be assigned to one field (best score wins, ties broken by order). */
export function detectFields(columns: string[], fields?: string[]): Record<string, string> {
  const targetFields = fields ?? Object.keys(FIELD_SYNONYMS);
  const colNorms = new Map(columns.map((c) => [c, normalizeText(c)]));

  const candidates: { score: number; field: string; col: string }[] = [];
  for (const field of targetFields) {
    for (const syn of FIELD_SYNONYMS[field] ?? []) {
      const synNorm = normalizeText(syn);
      for (const col of columns) {
        const score = scoreMatch(colNorms.get(col)!, synNorm);
        if (score) candidates.push({ score, field, col });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);

  const mapping: Record<string, string> = {};
  const usedCols = new Set<string>();
  for (const { field, col } of candidates) {
    if (mapping[field] || usedCols.has(col)) continue;
    mapping[field] = col;
    usedCols.add(col);
  }
  return mapping;
}

export function classifySheet(columns: string[]): "deals" | "revenue" | "unknown" {
  const detected = new Set(Object.keys(detectFields(columns)));
  let dealScore = 0;
  let revenueScore = 0;
  for (const f of detected) {
    if (DEAL_FIELD_HINTS.has(f)) dealScore++;
    if (REVENUE_FIELD_HINTS.has(f)) revenueScore++;
  }
  if (dealScore === 0 && revenueScore === 0) return "unknown";
  return dealScore >= revenueScore ? "deals" : "revenue";
}
