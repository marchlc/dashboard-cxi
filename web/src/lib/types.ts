export type Row = Record<string, unknown>;

export type SheetData = Row[];

export interface FunnelChartSpec {
  type: "funnel";
  data: { stage: string; count: number; conversion_from_prev: number | null }[];
}

export interface TrendChartSpec {
  type: "trend";
  data: { period: string; value: number }[];
}

export type ChartSpec = FunnelChartSpec | TrendChartSpec;

export interface KPIResult {
  id: string;
  available: boolean;
  value: number | null;
  display: string;
  reason: string | null;
  chart: ChartSpec | null;
  table: Row[] | null;
  note: string | null;
  extra: Record<string, unknown>;
}

export interface KPIInputs {
  remainingQuota?: number | null;
  cac?: number | null;
  marketingSpend?: number | null;
  salesSpend?: number | null;
  smSpendPrev?: number | null;
  grossMargin?: number | null; // fraction 0..1
}

export interface DetectionSummary {
  dealsFields: Record<string, string>;
  revenueFields: Record<string, string>;
  dealsRows: number;
  revenueRows: number;
  revenueIsTimeseries: boolean;
}
