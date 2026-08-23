import type { ChartSpec, DetectionSummary, KPIInputs, KPIResult, Row } from "./types";
import { fmtDays, fmtMoney, fmtMonths, fmtPct, fmtRatio } from "./format";
import { coerceBool, coerceDate, coerceNumeric } from "./textUtils";
import { inferStageOrder } from "./stageOrder";
import { groupBy, maxBy, meanBy, sumBy } from "./collections";
import { buildDealsTable, buildRevenueTable, type DealsTable, type RevenueTable, type RevenueWorkRow } from "./tables";

export type { KPIResult, KPIInputs, DetectionSummary, ChartSpec, Row };
export { buildDealsTable, buildRevenueTable };

function ok(
  id: string,
  value: number | null,
  display: string,
  opts: { chart?: ChartSpec | null; table?: Row[] | null; note?: string | null; extra?: Record<string, unknown> } = {}
): KPIResult {
  return {
    id,
    available: true,
    value,
    display,
    reason: null,
    chart: opts.chart ?? null,
    table: opts.table ?? null,
    note: opts.note ?? null,
    extra: opts.extra ?? {},
  };
}

function na(id: string, reason: string): KPIResult {
  return { id, available: false, value: null, display: "N/D", reason, chart: null, table: null, note: null, extra: {} };
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

// --------------------------------------------------------------------------
// Funil comercial
// --------------------------------------------------------------------------

export function kpiWinRate(d: DealsTable): KPIResult {
  if (!d.hasData) return na("win_rate", "Envie uma planilha de negócios/oportunidades (deals) para calcular.");
  const won = d.rows.filter((r) => r.isWon).length;
  const lost = d.rows.filter((r) => r.isLost).length;
  const closed = won + lost;
  if (closed === 0) return na("win_rate", "Não há negócios marcados como ganhos ou perdidos nos dados enviados.");
  const rate = won / closed;
  return ok("win_rate", rate, fmtPct(rate), { extra: { won, lost } });
}

export function kpiStageConversion(d: DealsTable): KPIResult {
  if (!d.hasData || !d.has("stage")) {
    return na("stage_conversion", "É necessária uma coluna de estágio/etapa do funil (ex: Stage).");
  }
  const stageValues = d.rows.map((r) => r.stage).filter((s): s is string => !!s);
  const order = inferStageOrder(stageValues);
  if (order.length < 2) return na("stage_conversion", "Foram encontradas menos de duas etapas distintas no funil.");

  const counts = new Map<string, number>();
  for (const s of stageValues) counts.set(s, (counts.get(s) ?? 0) + 1);

  const cumCounts: number[] = new Array(order.length);
  let running = 0;
  for (let i = order.length - 1; i >= 0; i--) {
    running += counts.get(order[i]) ?? 0;
    cumCounts[i] = running;
  }

  const rows = order.map((stage, i) => ({
    stage,
    count: cumCounts[i],
    conversion_from_prev: i > 0 && cumCounts[i - 1] > 0 ? cumCounts[i] / cumCounts[i - 1] : null,
  }));

  const overall = cumCounts[0] > 0 ? cumCounts[cumCounts.length - 1] / cumCounts[0] : null;
  const note =
    "Estimativa baseada na etapa atual de cada negócio (não há histórico de transição entre etapas nos dados enviados).";
  return ok("stage_conversion", overall, overall !== null ? fmtPct(overall) : "N/D", {
    chart: { type: "funnel", data: rows },
    table: rows,
    note,
  });
}

export function kpiPipelineCoverage(d: DealsTable, remainingQuota?: number | null): KPIResult {
  if (!d.hasData || !d.has("amount")) {
    return na("pipeline_coverage", "É necessária uma coluna de valor do negócio (ex: Amount).");
  }
  const openPipeline = sumBy(
    d.rows.filter((r) => !r.isWon && !r.isLost),
    (r) => r.amount
  );
  if (!remainingQuota) {
    return na(
      "pipeline_coverage",
      "Informe a meta restante do período (campo opcional no formulário de upload) para calcular pipeline aberto ÷ meta restante."
    );
  }
  if (remainingQuota <= 0) return na("pipeline_coverage", "A meta restante informada deve ser maior que zero.");
  const coverage = openPipeline / remainingQuota;
  return ok("pipeline_coverage", coverage, fmtRatio(coverage), { extra: { openPipeline, remainingQuota } });
}

export function kpiSalesCycle(d: DealsTable): KPIResult {
  if (!d.hasData || !d.has("created_date", "close_date")) {
    return na("sales_cycle", "São necessárias colunas de data de criação e de fechamento do negócio.");
  }
  const won = d.rows.filter((r) => r.isWon && r.createdDate && r.closeDate);
  if (won.length === 0) {
    return na("sales_cycle", "Não há negócios ganhos com data de criação e de fechamento preenchidas.");
  }
  const days = won
    .map((r) => (r.closeDate!.getTime() - r.createdDate!.getTime()) / 86_400_000)
    .filter((v) => v >= 0);
  if (days.length === 0) return na("sales_cycle", "As datas de criação/fechamento encontradas são inconsistentes.");
  const avgDays = days.reduce((a, b) => a + b, 0) / days.length;
  return ok("sales_cycle", avgDays, fmtDays(avgDays), { extra: { nDeals: days.length } });
}

export function kpiForecastAccuracy(d: DealsTable): KPIResult {
  if (!d.hasData || !d.has("forecast_amount", "amount")) {
    return na("forecast_accuracy", "É necessária uma coluna de valor previsto/forecast além do valor do negócio.");
  }
  const closed = d.rows.filter((r) => r.isWon || r.isLost);
  const forecastTotal = sumBy(closed, (r) => r.forecastAmount);
  const actualTotal = sumBy(
    closed.filter((r) => r.isWon),
    (r) => r.amount
  );
  if (!forecastTotal) return na("forecast_accuracy", "O total previsto (forecast) encontrado é zero.");
  const accuracy = Math.max(1 - Math.abs(forecastTotal - actualTotal) / forecastTotal, 0);
  return ok("forecast_accuracy", accuracy, fmtPct(accuracy), { extra: { forecastTotal, actualTotal } });
}

export function kpiQuotaAttainment(d: DealsTable): KPIResult {
  if (!d.hasData || !d.has("owner", "amount")) {
    return na("quota_attainment", "São necessárias colunas de responsável (rep) e valor do negócio.");
  }
  if (!d.has("quota")) {
    return na(
      "quota_attainment",
      "É necessária uma coluna de meta (quota) por vendedor — ou lançamentos de meta por responsável — para calcular quantos reps bateram a meta."
    );
  }
  const won = d.rows.filter((r) => r.isWon && r.owner);
  const byRepWon = groupBy(won, (r) => r.owner!);
  const byRepAll = groupBy(
    d.rows.filter((r) => r.owner),
    (r) => r.owner!
  );

  const joined: { owner: string; won: number; quota: number }[] = [];
  for (const owner of byRepAll.keys()) {
    const quota = maxBy(byRepAll.get(owner) ?? [], (r) => r.quota) ?? 0;
    if (quota > 0) {
      const wonAmount = sumBy(byRepWon.get(owner) ?? [], (r) => r.amount);
      joined.push({ owner, won: wonAmount, quota });
    }
  }
  if (joined.length === 0) return na("quota_attainment", "Não há metas (quota) maiores que zero associadas aos responsáveis.");
  const hit = joined.filter((j) => j.won >= j.quota).length;
  const rate = hit / joined.length;
  const table = joined.map((j) => ({
    owner: j.owner,
    won: fmtMoney(j.won),
    quota: fmtMoney(j.quota),
    attainment: j.quota ? fmtPct(j.won / j.quota) : "N/D",
  }));
  return ok("quota_attainment", rate, fmtPct(rate), { table, extra: { repsHit: hit, repsTotal: joined.length } });
}

export function kpiAvgDealSize(d: DealsTable): KPIResult {
  if (!d.hasData || !d.has("amount")) return na("avg_deal_size", "É necessária uma coluna de valor do negócio (ex: Amount).");
  const won = d.rows.filter((r) => r.isWon);
  if (won.length === 0) return na("avg_deal_size", "Não há negócios marcados como ganhos nos dados enviados.");
  const avg = meanBy(won, (r) => r.amount);
  if (avg === null) return na("avg_deal_size", "Não há negócios marcados como ganhos nos dados enviados.");
  return ok("avg_deal_size", avg, fmtMoney(avg), { extra: { nDeals: won.length } });
}

// --------------------------------------------------------------------------
// Receita recorrente (SaaS)
// --------------------------------------------------------------------------

function sumByCustomer(rows: RevenueWorkRow[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const row of rows) {
    if (row.customer === null) continue;
    map.set(row.customer, (map.get(row.customer) ?? 0) + (row.mrr ?? 0));
  }
  return map;
}

interface PeriodCohortFrames {
  prevRows: RevenueWorkRow[];
  currRows: RevenueWorkRow[];
  prevLabel: string;
  currLabel: string;
}

function periodCohortFrames(r: RevenueTable): PeriodCohortFrames | null {
  const withPeriod = r.rows.filter((row) => row.period !== null);
  const byKey = groupBy(withPeriod, (row) => row.period!.getTime());
  const keys = [...byKey.keys()].sort((a, b) => a - b);
  if (keys.length < 2) return null;
  const prevKey = keys[keys.length - 2];
  const currKey = keys[keys.length - 1];
  return {
    prevRows: byKey.get(prevKey)!,
    currRows: byKey.get(currKey)!,
    prevLabel: new Date(prevKey).toISOString().slice(0, 10),
    currLabel: new Date(currKey).toISOString().slice(0, 10),
  };
}

export function kpiArrMrr(r: RevenueTable): KPIResult {
  if (!r.hasData || !r.hasMrr) return na("arr_mrr", "Envie uma planilha de clientes/receita recorrente com MRR ou ARR.");

  let snapshotRows: RevenueWorkRow[];
  let chart: ChartSpec | null = null;
  if (r.isTimeseries) {
    const withPeriod = r.rows.filter((row) => row.period !== null);
    const latestPeriod = Math.max(...withPeriod.map((row) => row.period!.getTime()));
    snapshotRows = withPeriod.filter((row) => row.period!.getTime() === latestPeriod);

    const byMonth = new Map<string, number>();
    for (const row of withPeriod) {
      const d = row.period!;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      byMonth.set(key, (byMonth.get(key) ?? 0) + (row.mrr ?? 0));
    }
    const sortedKeys = [...byMonth.keys()].sort();
    chart = { type: "trend", data: sortedKeys.map((k) => ({ period: k, value: byMonth.get(k)! })) };
  } else {
    snapshotRows = r.rows;
  }

  const mrrTotal = sumBy(snapshotRows, (row) => row.mrr);
  const arrTotal = mrrTotal * 12;
  return ok("arr_mrr", arrTotal, `MRR ${fmtMoney(mrrTotal)} · ARR ${fmtMoney(arrTotal)}`, {
    chart,
    extra: { mrr: mrrTotal, arr: arrTotal },
  });
}

export function kpiNrr(r: RevenueTable): KPIResult {
  if (!r.hasData || !r.hasMrr) return na("nrr", "Envie uma planilha de receita recorrente (MRR) por cliente.");
  if (!r.isTimeseries || !(r.has("customer_id") || r.has("customer_name"))) {
    return na(
      "nrr",
      "Para calcular NRR são necessários pelo menos dois períodos (ex: coluna de mês) de MRR por cliente, para comparar a base existente entre os períodos."
    );
  }
  const frames = periodCohortFrames(r);
  if (!frames) return na("nrr", "Não há pelo menos dois períodos distintos de MRR para comparar.");
  const prevMap = sumByCustomer(frames.prevRows);
  const currMap = sumByCustomer(frames.currRows);
  const cohort = [...prevMap.entries()].filter(([, v]) => v > 0).map(([k]) => k);
  if (cohort.length === 0) {
    return na("nrr", "Não há clientes com MRR positivo no período anterior para formar a base (cohort).");
  }
  const startingMrr = sumBy(cohort, (c) => prevMap.get(c)!);
  const endingMrr = sumBy(cohort, (c) => currMap.get(c) ?? 0);
  const nrr = endingMrr / startingMrr;
  return ok("nrr", nrr, fmtPct(nrr), {
    extra: { prevPeriod: frames.prevLabel, currPeriod: frames.currLabel, startingMrr, endingMrr },
  });
}

export function kpiGrr(r: RevenueTable): KPIResult {
  if (!r.hasData || !r.hasMrr) return na("grr", "Envie uma planilha de receita recorrente (MRR) por cliente.");
  if (!r.isTimeseries) {
    return na(
      "grr",
      "Para calcular GRR são necessários pelo menos dois períodos de MRR por cliente, desconsiderando expansão (upsell)."
    );
  }
  const frames = periodCohortFrames(r);
  if (!frames) return na("grr", "Não há pelo menos dois períodos distintos de MRR para comparar.");
  const prevMap = sumByCustomer(frames.prevRows);
  const currMap = sumByCustomer(frames.currRows);
  const cohort = [...prevMap.entries()].filter(([, v]) => v > 0).map(([k]) => k);
  if (cohort.length === 0) {
    return na("grr", "Não há clientes com MRR positivo no período anterior para formar a base (cohort).");
  }
  const startingMrr = sumBy(cohort, (c) => prevMap.get(c)!);
  const endingCapped = sumBy(cohort, (c) => Math.min(currMap.get(c) ?? 0, prevMap.get(c)!));
  const grr = endingCapped / startingMrr;
  return ok("grr", grr, fmtPct(grr), { extra: { prevPeriod: frames.prevLabel, currPeriod: frames.currLabel } });
}

export function kpiCacPayback(r: RevenueTable, cacInput?: number | null, grossMarginInput?: number | null): KPIResult {
  if (!r.hasData || !r.hasMrr) return na("cac_payback", "Envie uma planilha de receita recorrente (MRR) por cliente.");
  const cac = cacInput;
  if (!cac) return na("cac_payback", "Informe o CAC (custo de aquisição por cliente) no formulário de upload.");

  let arpaRows: RevenueWorkRow[] | null = null;
  if (r.has("new_customer")) {
    arpaRows = r.rows.filter((row) => coerceBool(row.raw[r.fields.new_customer]) ?? false);
  } else if (r.isTimeseries) {
    const frames = periodCohortFrames(r);
    if (frames) {
      const prevCustomers = new Set(
        frames.prevRows.filter((row) => (row.mrr ?? 0) > 0).map((row) => row.customer)
      );
      const newIds = new Set(
        [...new Set(frames.currRows.map((row) => row.customer))].filter((c) => c !== null && !prevCustomers.has(c))
      );
      arpaRows = frames.currRows.filter((row) => newIds.has(row.customer));
    }
  }
  if (!arpaRows || arpaRows.length === 0) arpaRows = r.rows;

  const arpa = meanBy(arpaRows, (row) => row.mrr);
  if (!arpa) return na("cac_payback", "Não foi possível estimar a receita média mensal por cliente novo (ARPA).");
  const margin = grossMarginInput || 1;
  const months = cac / (arpa * margin);
  return ok("cac_payback", months, fmtMonths(months), { extra: { cac, arpa, grossMargin: margin } });
}

export function kpiMagicNumber(r: RevenueTable, smSpendPrev?: number | null): KPIResult {
  if (!r.hasData || !r.hasMrr || !r.isTimeseries) {
    return na("magic_number", "É necessária uma série de receita recorrente com pelo menos dois períodos (trimestres).");
  }
  const frames = periodCohortFrames(r);
  if (!frames) return na("magic_number", "Não há pelo menos dois períodos distintos de receita para comparar.");
  const prevRevenue = sumBy(frames.prevRows, (row) => row.mrr) * 3;
  const currRevenue = sumBy(frames.currRows, (row) => row.mrr) * 3;
  if (smSpendPrev === undefined || smSpendPrev === null) {
    return na(
      "magic_number",
      "Informe o investimento em vendas & marketing do período anterior no formulário de upload para calcular o magic number."
    );
  }
  if (!smSpendPrev) return na("magic_number", "O investimento em vendas & marketing informado é zero.");
  const magic = (currRevenue - prevRevenue) / smSpendPrev;
  return ok("magic_number", magic, fmtRatio(magic), { extra: { prevRevenue, currRevenue } });
}

// --------------------------------------------------------------------------
// Transversais
// --------------------------------------------------------------------------

export function kpiCac(
  r: RevenueTable,
  cacInput?: number | null,
  marketingSpendInput?: number | null,
  salesSpendInput?: number | null
): KPIResult {
  if (cacInput) return ok("cac", cacInput, fmtMoney(cacInput), { extra: { source: "informado manualmente" } });

  let spend: number | null = null;
  if (r.hasData && r.has("marketing_spend")) {
    spend = sumBy(r.rows, (row) => coerceNumeric(row.raw[r.fields.marketing_spend]));
  }
  if (r.hasData && r.has("sales_spend")) {
    const salesTotal = sumBy(r.rows, (row) => coerceNumeric(row.raw[r.fields.sales_spend]));
    spend = (spend ?? 0) + salesTotal;
  }
  if (spend === null && (marketingSpendInput || salesSpendInput)) {
    spend = (marketingSpendInput ?? 0) + (salesSpendInput ?? 0);
  }

  let newCustomers: number | null = null;
  if (r.hasData) {
    if (r.has("new_customer")) {
      newCustomers = r.rows.filter((row) => coerceBool(row.raw[r.fields.new_customer]) ?? false).length;
    } else if (r.isTimeseries) {
      const frames = periodCohortFrames(r);
      if (frames) {
        const prevCustomers = new Set(frames.prevRows.map((row) => row.customer));
        const currCustomers = new Set(frames.currRows.map((row) => row.customer));
        newCustomers = [...currCustomers].filter((c) => c !== null && !prevCustomers.has(c)).length;
      }
    } else if (r.has("customer_id") || r.has("customer_name")) {
      newCustomers = new Set(r.rows.map((row) => row.customer)).size;
    }
  }

  if (spend === null) {
    return na(
      "cac",
      "Informe o CAC diretamente, ou o investimento em marketing/vendas do período no formulário de upload (colunas 'Marketing Spend'/'Sales Spend' também são aceitas)."
    );
  }
  if (!newCustomers) return na("cac", "Não foi possível identificar quantos clientes novos foram adquiridos no período.");
  const cac = spend / newCustomers;
  return ok("cac", cac, fmtMoney(cac), { extra: { spend, newCustomers } });
}

export function kpiChurn(r: RevenueTable): KPIResult {
  if (r.hasData && r.hasMrr) {
    if (r.isTimeseries) {
      const frames = periodCohortFrames(r);
      if (frames) {
        const prevMap = sumByCustomer(frames.prevRows);
        const currMap = sumByCustomer(frames.currRows);
        const cohort = [...prevMap.entries()].filter(([, v]) => v > 0).map(([k]) => k);
        if (cohort.length > 0) {
          const starting = sumBy(cohort, (c) => prevMap.get(c)!);
          const lost = sumBy(cohort, (c) => Math.max((prevMap.get(c) ?? 0) - (currMap.get(c) ?? 0), 0));
          const rate = starting ? lost / starting : null;
          if (rate !== null) {
            const withPeriod = r.rows.filter((row) => row.period !== null);
            const byKey = groupBy(withPeriod, (row) => row.period!.getTime());
            const keys = [...byKey.keys()].sort((a, b) => a - b);
            const trend: { period: string; value: number }[] = [];
            for (let i = 1; i < keys.length; i++) {
              const pm = sumByCustomer(byKey.get(keys[i - 1])!);
              const cm = sumByCustomer(byKey.get(keys[i])!);
              const coh = [...pm.entries()].filter(([, v]) => v > 0).map(([k]) => k);
              if (coh.length === 0) continue;
              const st = sumBy(coh, (c) => pm.get(c)!);
              const ls = sumBy(coh, (c) => Math.max((pm.get(c) ?? 0) - (cm.get(c) ?? 0), 0));
              trend.push({ period: new Date(keys[i]).toISOString().slice(0, 7), value: st ? ls / st : 0 });
            }
            return ok("churn", rate, fmtPct(rate), {
              chart: { type: "trend", data: trend },
              extra: { kind: "churn de receita (MRR)" },
            });
          }
        }
      }
    } else {
      const hasCustomerCol = !!(r.fields.customer_id || r.fields.customer_name);
      const distinctCustomers = new Set(r.rows.map((row) => row.customer).filter((c): c is string => c !== null));
      const total = hasCustomerCol ? distinctCustomers.size : r.rows.length;
      const churnedRows = r.rows.filter((row) => row.churned);
      const churned = hasCustomerCol
        ? new Set(churnedRows.map((row) => row.customer)).size
        : churnedRows.length;
      if (total) {
        const rate = churned / total;
        return ok("churn", rate, fmtPct(rate), { extra: { kind: "churn de clientes", churned, total } });
      }
    }
  }

  if (r.hasData && r.has("purchase_count")) {
    const counts = r.rows
      .map((row) => coerceNumeric(row.raw[r.fields.purchase_count]))
      .filter((v): v is number => v !== null);
    const repeat = counts.filter((c) => c > 1).length;
    const total = counts.length;
    if (total) {
      const rate = repeat / total;
      return ok("churn", rate, fmtPct(rate), { extra: { kind: "taxa de recompra/retenção (modelo transacional)" } });
    }
  }

  return na(
    "churn",
    "Envie uma planilha de clientes com indicador de cancelamento (coluna 'Churned'), MRR em pelo menos dois períodos, ou número de pedidos por cliente (para negócios transacionais, vira taxa de recompra)."
  );
}

export function kpiCltv(r: RevenueTable, grossMarginInput?: number | null): KPIResult {
  if (!r.hasData || !r.hasMrr) return na("cltv", "Envie uma planilha de receita recorrente (MRR) por cliente.");
  const churnResult = kpiChurn(r);
  if (!churnResult.available || !churnResult.value) {
    return na("cltv", "É necessário calcular a taxa de churn primeiro (ver KPI de Churn) para estimar o CLTV.");
  }
  const positiveMrr = r.rows.filter((row) => (row.mrr ?? 0) > 0);
  const arpa = meanBy(positiveMrr, (row) => row.mrr);
  if (!arpa) return na("cltv", "Não foi possível estimar a receita média por cliente (ARPA).");
  const margin = grossMarginInput || 1;
  const monthlyChurn = churnResult.value;
  const cltv = (arpa * margin) / monthlyChurn;
  return ok("cltv", cltv, fmtMoney(cltv), { extra: { arpa, monthlyChurn, grossMargin: margin } });
}

export function kpiLtvCac(cltvResult: KPIResult, cacResult: KPIResult): KPIResult {
  if (!cltvResult.available || !cacResult.available) {
    const missing: string[] = [];
    if (!cltvResult.available) missing.push("CLTV");
    if (!cacResult.available) missing.push("CAC");
    return na("ltv_cac", `Depende do cálculo de ${missing.join(", ")} (veja os KPIs correspondentes).`);
  }
  if (!cacResult.value) return na("ltv_cac", "O CAC calculado é zero.");
  const ratio = cltvResult.value! / cacResult.value;
  return ok("ltv_cac", ratio, fmtRatio(ratio));
}

export function kpiHealthScore(r: RevenueTable): KPIResult {
  if (!r.hasData) return na("health_score", "Envie uma planilha de clientes para calcular um health score.");

  if (r.has("health_score")) {
    const values = r.rows
      .map((row) => coerceNumeric(row.raw[r.fields.health_score]))
      .filter((v): v is number => v !== null);
    if (values.length === 0) return na("health_score", "A coluna de health score não contém valores numéricos válidos.");
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    return ok("health_score", avg, avg.toFixed(1), { note: "Calculado a partir da coluna de health score enviada." });
  }

  const signals: (number | null)[][] = [];
  const signalNames: string[] = [];

  if (r.has("last_activity_date")) {
    const recencyDaysRaw = r.rows.map((row) => {
      const last = coerceDate(row.raw[r.fields.last_activity_date]);
      return last ? (Date.now() - last.getTime()) / 86_400_000 : null;
    });
    const validDays = recencyDaysRaw.filter((v): v is number => v !== null);
    if (validDays.length) {
      const maxDays = Math.max(...validDays, 1);
      signals.push(recencyDaysRaw.map((v) => (v === null ? null : clamp01(1 - Math.max(v, 0) / maxDays))));
      signalNames.push("recência");
    }
  }
  const maxMrr = Math.max(...r.rows.map((row) => row.mrr ?? 0), 0);
  if (maxMrr > 0) {
    signals.push(r.rows.map((row) => (row.mrr === null ? null : clamp01(row.mrr / maxMrr))));
    signalNames.push("monetário");
  }
  if (r.has("purchase_count")) {
    const freqRaw = r.rows.map((row) => coerceNumeric(row.raw[r.fields.purchase_count]));
    const maxFreq = Math.max(...freqRaw.filter((v): v is number => v !== null), 0);
    if (maxFreq > 0) {
      signals.push(freqRaw.map((v) => (v === null ? null : clamp01(v / maxFreq))));
      signalNames.push("frequência");
    }
  }

  if (signals.length === 0) {
    return na(
      "health_score",
      "Para estimar um health score são necessárias colunas como 'Health Score' pronta, ou sinais como última atividade, MRR e frequência de pedidos por cliente."
    );
  }

  const compositePerRow: number[] = [];
  for (let i = 0; i < r.rows.length; i++) {
    const vals = signals.map((sig) => sig[i]).filter((v): v is number => v !== null);
    if (vals.length) compositePerRow.push((vals.reduce((a, b) => a + b, 0) / vals.length) * 100);
  }
  if (compositePerRow.length === 0) return na("health_score", "Não há dados suficientes por cliente para compor o health score.");
  const avg = compositePerRow.reduce((a, b) => a + b, 0) / compositePerRow.length;
  const note = `Score composto (0-100) estimado a partir de sinais disponíveis (${signalNames.join(", ")}); não é um health score oficial de CS.`;
  return ok("health_score", avg, avg.toFixed(1), { note });
}

export function kpiRevenuePerRep(d: DealsTable): KPIResult {
  if (!d.hasData || !d.has("owner", "amount")) {
    return na("revenue_per_rep", "São necessárias colunas de responsável (rep) e valor do negócio.");
  }
  const won = d.rows.filter((r) => r.isWon);
  if (won.length === 0) return na("revenue_per_rep", "Não há negócios marcados como ganhos nos dados enviados.");
  const total = sumBy(won, (r) => r.amount);
  const reps = new Set(won.map((r) => r.owner).filter((o): o is string => !!o));
  if (reps.size === 0) return na("revenue_per_rep", "Não foi possível identificar vendedores distintos.");
  const perRep = total / reps.size;
  const byRep = groupBy(won, (r) => r.owner ?? "—");
  const table = [...byRep.entries()]
    .map(([owner, rows]) => ({ owner, revenue: sumBy(rows, (r) => r.amount) }))
    .sort((a, b) => b.revenue - a.revenue)
    .map((row) => ({ owner: row.owner, revenue: fmtMoney(row.revenue) }));
  return ok("revenue_per_rep", perRep, fmtMoney(perRep), { table, extra: { nReps: reps.size } });
}

// --------------------------------------------------------------------------
// Orchestrator
// --------------------------------------------------------------------------

export function computeAll(
  dealsRows: Row[] | null | undefined,
  revenueRows: Row[] | null | undefined,
  inputs: KPIInputs = {}
): Record<string, KPIResult> {
  const d = buildDealsTable(dealsRows);
  const r = buildRevenueTable(revenueRows);

  const results: Record<string, KPIResult> = {};
  results.win_rate = kpiWinRate(d);
  results.stage_conversion = kpiStageConversion(d);
  results.pipeline_coverage = kpiPipelineCoverage(d, inputs.remainingQuota);
  results.sales_cycle = kpiSalesCycle(d);
  results.forecast_accuracy = kpiForecastAccuracy(d);
  results.quota_attainment = kpiQuotaAttainment(d);
  results.avg_deal_size = kpiAvgDealSize(d);

  results.arr_mrr = kpiArrMrr(r);
  results.nrr = kpiNrr(r);
  results.grr = kpiGrr(r);
  results.cac_payback = kpiCacPayback(r, inputs.cac, inputs.grossMargin);
  results.magic_number = kpiMagicNumber(r, inputs.smSpendPrev);

  results.cac = kpiCac(r, inputs.cac, inputs.marketingSpend, inputs.salesSpend);
  results.churn = kpiChurn(r);
  results.cltv = kpiCltv(r, inputs.grossMargin);
  results.ltv_cac = kpiLtvCac(results.cltv, results.cac);
  results.health_score = kpiHealthScore(r);
  results.revenue_per_rep = kpiRevenuePerRep(d);

  return results;
}

export function detectionSummary(dealsRows: Row[] | null | undefined, revenueRows: Row[] | null | undefined): DetectionSummary {
  const d = buildDealsTable(dealsRows);
  const r = buildRevenueTable(revenueRows);
  return {
    dealsFields: d.fields,
    revenueFields: r.fields,
    dealsRows: d.rows.length,
    revenueRows: r.rows.length,
    revenueIsTimeseries: r.isTimeseries,
  };
}

export { classifySheet } from "./fieldDetection";
