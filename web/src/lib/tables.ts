import type { Row } from "./types";
import { coerceBool, coerceDate, coerceNumeric, normalizeText } from "./textUtils";
import { detectFields, DEAL_FIELD_HINTS, REVENUE_FIELD_HINTS } from "./fieldDetection";

export interface DealWorkRow {
  raw: Row;
  amount: number | null;
  forecastAmount: number | null;
  quota: number | null;
  createdDate: Date | null;
  closeDate: Date | null;
  stage: string | null;
  owner: string | null;
  isWon: boolean;
  isLost: boolean;
}

export interface DealsTable {
  fields: Record<string, string>;
  rows: DealWorkRow[];
  hasData: boolean;
  has(...fields: string[]): boolean;
}

const DEAL_EXTRA_FIELDS = ["deal_id", "deal_name", "forecast_amount", "quota"];

export function buildDealsTable(rawRows: Row[] | null | undefined): DealsTable {
  const empty: DealsTable = {
    fields: {},
    rows: [],
    hasData: false,
    has: () => false,
  };
  if (!rawRows || rawRows.length === 0) return empty;

  const columns = Object.keys(rawRows[0]);
  const fields = detectFields(columns, [...DEAL_FIELD_HINTS, ...DEAL_EXTRA_FIELDS]);
  const has = (...fs: string[]) => fs.every((f) => f in fields);

  const rows: DealWorkRow[] = rawRows.map((raw) => {
    const amount = fields.amount ? coerceNumeric(raw[fields.amount]) : null;
    const forecastAmount = fields.forecast_amount ? coerceNumeric(raw[fields.forecast_amount]) : null;
    const quota = fields.quota ? coerceNumeric(raw[fields.quota]) : null;
    const createdDate = fields.created_date ? coerceDate(raw[fields.created_date]) : null;
    const closeDate = fields.close_date ? coerceDate(raw[fields.close_date]) : null;
    const stage = fields.stage ? String(raw[fields.stage] ?? "").trim() : null;
    const owner = fields.owner ? String(raw[fields.owner] ?? "").trim() : null;

    const statusCol = fields.status ?? fields.stage;
    let wonFromStatus = false;
    let lostFromStatus = false;
    if (statusCol) {
      const n = normalizeText(raw[statusCol]);
      wonFromStatus = n.includes("won") || n.includes("ganho");
      lostFromStatus = n.includes("lost") || n.includes("perdid");
    }
    const isWon = (fields.is_won ? coerceBool(raw[fields.is_won]) : null) ?? wonFromStatus;
    const isLost = (fields.is_lost ? coerceBool(raw[fields.is_lost]) : null) ?? lostFromStatus;

    return { raw, amount, forecastAmount, quota, createdDate, closeDate, stage, owner, isWon, isLost };
  });

  return { fields, rows, hasData: rows.length > 0, has };
}

export interface RevenueWorkRow {
  raw: Row;
  mrr: number | null;
  arr: number | null;
  period: Date | null;
  churned: boolean;
  expansion: number | null;
  contraction: number | null;
  customer: string | null;
}

export interface RevenueTable {
  fields: Record<string, string>;
  rows: RevenueWorkRow[];
  hasData: boolean;
  hasMrr: boolean;
  isTimeseries: boolean;
  has(...fields: string[]): boolean;
}

const REVENUE_EXTRA_FIELDS = [
  "period", "arr", "expansion", "contraction", "new_mrr", "segment",
  "new_customer", "gross_margin", "purchase_count", "health_score",
  "last_activity_date", "customer_name",
];

export function buildRevenueTable(rawRows: Row[] | null | undefined): RevenueTable {
  const empty: RevenueTable = {
    fields: {},
    rows: [],
    hasData: false,
    hasMrr: false,
    isTimeseries: false,
    has: () => false,
  };
  if (!rawRows || rawRows.length === 0) return empty;

  const columns = Object.keys(rawRows[0]);
  const fields = detectFields(columns, [...REVENUE_FIELD_HINTS, ...REVENUE_EXTRA_FIELDS]);
  const has = (...fs: string[]) => fs.every((f) => f in fields);
  const customerCol = fields.customer_id ?? fields.customer_name;

  let periodNonNullCount = 0;
  const rows: RevenueWorkRow[] = rawRows.map((raw) => {
    let mrr: number | null = null;
    let arr: number | null = null;
    if (fields.mrr) {
      mrr = coerceNumeric(raw[fields.mrr]);
    } else if (fields.arr) {
      const arrVal = coerceNumeric(raw[fields.arr]);
      mrr = arrVal !== null ? arrVal / 12 : null;
    }
    if (fields.arr) {
      arr = coerceNumeric(raw[fields.arr]);
    } else if (mrr !== null) {
      arr = mrr * 12;
    }

    const period = fields.period ? coerceDate(raw[fields.period]) : null;
    if (period !== null) periodNonNullCount++;

    let churned = fields.churned ? coerceBool(raw[fields.churned]) ?? false : false;
    if (fields.churn_date) {
      const churnDate = coerceDate(raw[fields.churn_date]);
      churned = churned || churnDate !== null;
    }

    const expansion = fields.expansion ? coerceNumeric(raw[fields.expansion]) ?? 0 : null;
    const contraction = fields.contraction ? coerceNumeric(raw[fields.contraction]) ?? 0 : null;
    const customer = customerCol ? String(raw[customerCol] ?? "") : null;

    return { raw, mrr, arr, period, churned, expansion, contraction, customer };
  });

  // Mirrors the Python engine's "_mrr" column-existence check: true whenever
  // an MRR or ARR column was detected, even if a given row's value is null.
  const hasMrr = !!fields.mrr || !!fields.arr;
  const isTimeseries = !!fields.period && periodNonNullCount >= 2;

  return { fields, rows, hasData: rows.length > 0, hasMrr, isTimeseries, has };
}
