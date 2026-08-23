export interface KPIDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  formula: string;
}

export const CATEGORY_FUNIL = "Funil comercial";
export const CATEGORY_RECORRENTE = "Receita recorrente";
export const CATEGORY_TRANSVERSAL = "Transversais";

export const CATEGORIES = [CATEGORY_FUNIL, CATEGORY_RECORRENTE, CATEGORY_TRANSVERSAL];

export const CATEGORY_SUBTITLES: Record<string, string> = {
  [CATEGORY_FUNIL]: "Comuns a qualquer segmento",
  [CATEGORY_RECORRENTE]: "Condicionais a receita recorrente (SaaS, assinatura, contrato renovável)",
  [CATEGORY_TRANSVERSAL]: "Transversais, com cálculo adaptado ao modelo de negócio",
};

export const KPI_DEFINITIONS: Record<string, KPIDefinition> = {
  win_rate: {
    id: "win_rate",
    name: "Win rate",
    category: CATEGORY_FUNIL,
    description: "Percentual de negócios fechados que foram ganhos.",
    formula: "Negócios ganhos ÷ (negócios ganhos + negócios perdidos)",
  },
  stage_conversion: {
    id: "stage_conversion",
    name: "Conversão por estágio",
    category: CATEGORY_FUNIL,
    description: "Percentual de negócios que avança de uma etapa do funil para a próxima.",
    formula: "Negócios na etapa N+1 (ou além) ÷ negócios na etapa N (ou além)",
  },
  pipeline_coverage: {
    id: "pipeline_coverage",
    name: "Pipeline coverage",
    category: CATEGORY_FUNIL,
    description: "Mede se há volume de pipeline suficiente para bater a meta do período.",
    formula: "Valor do pipeline aberto ÷ meta restante do período",
  },
  sales_cycle: {
    id: "sales_cycle",
    name: "Sales cycle length",
    category: CATEGORY_FUNIL,
    description: "Tempo médio entre a criação e o fechamento de um negócio ganho.",
    formula: "Média de (data de fechamento − data de criação) dos negócios ganhos",
  },
  forecast_accuracy: {
    id: "forecast_accuracy",
    name: "Forecast accuracy",
    category: CATEGORY_FUNIL,
    description: "Mede a confiabilidade da previsão de vendas comparando previsto vs. realizado.",
    formula: "1 − |valor previsto − valor realizado| ÷ valor previsto",
  },
  quota_attainment: {
    id: "quota_attainment",
    name: "Quota attainment",
    category: CATEGORY_FUNIL,
    description: "Percentual de vendedores (reps) que bateram a meta individual no período.",
    formula: "Nº de reps com vendas ganhas ≥ meta individual ÷ total de reps",
  },
  avg_deal_size: {
    id: "avg_deal_size",
    name: "Average deal size / ACV",
    category: CATEGORY_FUNIL,
    description: "Valor médio por contrato fechado (ticket médio de vendas).",
    formula: "Soma do valor dos negócios ganhos ÷ nº de negócios ganhos",
  },
  arr_mrr: {
    id: "arr_mrr",
    name: "ARR / MRR",
    category: CATEGORY_RECORRENTE,
    description: "Receita recorrente anual (ARR) e mensal (MRR); a base do negócio de assinatura.",
    formula: "MRR = soma do valor recorrente mensal ativo · ARR = MRR × 12",
  },
  nrr: {
    id: "nrr",
    name: "NRR (Net Revenue Retention)",
    category: CATEGORY_RECORRENTE,
    description:
      "Receita retida + expandida numa base de clientes já existente. Acima de 100% indica crescimento mesmo sem novos clientes.",
    formula: "(MRR inicial + expansão − contração − churn) da mesma base ÷ MRR inicial",
  },
  grr: {
    id: "grr",
    name: "GRR (Gross Revenue Retention)",
    category: CATEGORY_RECORRENTE,
    description: "Receita retida sem contar expansão/upsell — mede a retenção pura.",
    formula: "(MRR inicial − contração − churn) da mesma base ÷ MRR inicial, limitado a 100%",
  },
  cac_payback: {
    id: "cac_payback",
    name: "CAC payback period",
    category: CATEGORY_RECORRENTE,
    description: "Quantos meses são necessários para recuperar o custo de aquisição via receita recorrente.",
    formula: "CAC ÷ (receita média mensal por cliente novo × margem bruta)",
  },
  magic_number: {
    id: "magic_number",
    name: "Magic number",
    category: CATEGORY_RECORRENTE,
    description: "Eficiência do investimento em vendas/marketing na geração de receita nova.",
    formula:
      "(Receita do período atual − receita do período anterior) × 4 ÷ investimento em vendas & marketing do período anterior",
  },
  cac: {
    id: "cac",
    name: "CAC",
    category: CATEGORY_TRANSVERSAL,
    description: "Custo médio para adquirir um cliente novo.",
    formula: "Investimento em vendas & marketing do período ÷ nº de clientes novos adquiridos",
  },
  cltv: {
    id: "cltv",
    name: "CLTV (Customer Lifetime Value)",
    category: CATEGORY_TRANSVERSAL,
    description: "Valor total que um cliente gera ao longo de todo o relacionamento.",
    formula: "(Receita média por cliente × margem bruta) ÷ taxa de churn mensal",
  },
  ltv_cac: {
    id: "ltv_cac",
    name: "LTV:CAC ratio",
    category: CATEGORY_TRANSVERSAL,
    description: "Retorno sobre o investimento em aquisição de clientes. ≥3:1 é referência saudável.",
    formula: "CLTV ÷ CAC",
  },
  churn: {
    id: "churn",
    name: "Churn rate",
    category: CATEGORY_TRANSVERSAL,
    description:
      "Percentual de clientes ou receita perdidos no período. Em negócios transacionais, vira taxa de recompra/retenção em vez de churn de MRR.",
    formula: "Clientes (ou MRR) perdidos no período ÷ clientes (ou MRR) no início do período",
  },
  health_score: {
    id: "health_score",
    name: "Health score",
    category: CATEGORY_TRANSVERSAL,
    description: "Indicador composto (0-100) de risco de perda do cliente.",
    formula: "Média de sinais disponíveis (recência, valor recorrente, frequência de compra) normalizados de 0 a 1, × 100",
  },
  revenue_per_rep: {
    id: "revenue_per_rep",
    name: "Revenue per rep",
    category: CATEGORY_TRANSVERSAL,
    description: "Produtividade média de receita gerada por vendedor.",
    formula: "Soma do valor dos negócios ganhos ÷ nº de vendedores (reps) distintos",
  },
};

export const KPI_ORDER: string[] = [
  "win_rate", "stage_conversion", "pipeline_coverage", "sales_cycle",
  "forecast_accuracy", "quota_attainment", "avg_deal_size",
  "arr_mrr", "nrr", "grr", "cac_payback", "magic_number",
  "cac", "cltv", "ltv_cac", "churn", "health_score", "revenue_per_rep",
];

export function kpisByCategory(): Record<string, KPIDefinition[]> {
  const grouped: Record<string, KPIDefinition[]> = {};
  for (const c of CATEGORIES) grouped[c] = [];
  for (const id of KPI_ORDER) {
    const d = KPI_DEFINITIONS[id];
    grouped[d.category].push(d);
  }
  return grouped;
}
