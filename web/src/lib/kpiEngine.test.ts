import { describe, expect, it } from "vitest";
import { coerceNumeric, normalizeText } from "./textUtils";
import { detectFields } from "./fieldDetection";
import { inferStageOrder } from "./stageOrder";
import { computeAll } from "./kpiEngine";
import type { Row } from "./types";

describe("normalizeText", () => {
  it("strips accents and punctuation", () => {
    expect(normalizeText("Não Ganho!")).toBe("nao ganho");
  });
});

describe("detectFields", () => {
  it("detects deal fields by synonym", () => {
    const fields = detectFields(["Deal Amount", "Sales Stage", "Close Date"]);
    expect(fields.amount).toBe("Deal Amount");
    expect(fields.stage).toBe("Sales Stage");
    expect(fields.close_date).toBe("Close Date");
  });
});

describe("coerceNumeric", () => {
  it("handles currency and percentage formats", () => {
    expect(coerceNumeric("R$ 1.234,56")).toBeCloseTo(1234.56, 2);
    expect(coerceNumeric("$2,345.67")).toBeCloseTo(2345.67, 2);
    expect(coerceNumeric("87%")).toBeCloseTo(0.87, 2);
    expect(coerceNumeric(null)).toBeNull();
  });
});

describe("inferStageOrder", () => {
  it("orders known stages before unknowns and pins Won last", () => {
    const stages = [
      ...Array(50).fill("Lead"),
      ...Array(20).fill("Proposal"),
      ...Array(10).fill("Closed Won"),
      ...Array(15).fill("Closed Lost"),
    ];
    const order = inferStageOrder(stages);
    expect(order.indexOf("Lead")).toBeLessThan(order.indexOf("Proposal"));
    expect(order[order.length - 1]).toBe("Closed Won");
    expect(order).not.toContain("Closed Lost");
  });
});

function buildSyntheticDeals(): Row[] {
  const stages = ["Lead", "SQL", "Discovery", "Proposal", "Negotiation"];
  const rows: Row[] = [];
  for (let i = 0; i < 200; i++) {
    const created = new Date(2025, 0, 1 + (i % 200));
    const roll = (i * 37) % 100;
    let stage: string;
    if (roll < 35) stage = "Closed Won";
    else if (roll < 55) stage = "Closed Lost";
    else stage = stages[i % stages.length];
    const isClosed = stage === "Closed Won" || stage === "Closed Lost";
    const closeDate = isClosed ? new Date(2025, 0, 1 + (i % 200) + 30) : null;
    rows.push({
      "Deal ID": `D-${i}`,
      Stage: stage,
      Amount: 5000 + (i % 10) * 1000,
      "Forecast Amount": 5200 + (i % 10) * 1000,
      "Created Date": created.toISOString().slice(0, 10),
      "Close Date": closeDate ? closeDate.toISOString().slice(0, 10) : null,
      Owner: `Rep ${i % 4}`,
      Quota: 100000,
    });
  }
  return rows;
}

function buildSyntheticRevenue(): Row[] {
  const rows: Row[] = [];
  const months = ["2025-01-01", "2025-02-01", "2025-03-01", "2025-04-01"];
  for (let c = 0; c < 30; c++) {
    let mrr = 500 + c * 20;
    for (let m = 0; m < months.length; m++) {
      mrr = mrr * (1 + 0.02);
      rows.push({
        "Customer ID": `C-${c}`,
        Month: months[m],
        MRR: c % 10 === 0 && m >= 2 ? 0 : Math.round(mrr),
        Churned: c % 10 === 0 && m >= 2,
      });
    }
  }
  return rows;
}

describe("computeAll on synthetic dataset", () => {
  const deals = buildSyntheticDeals();
  const revenue = buildSyntheticRevenue();

  it("computes every KPI id, available or with a reason", () => {
    const results = computeAll(deals, revenue, {
      remainingQuota: 200000,
      cac: 900,
      grossMargin: 0.8,
      smSpendPrev: 100000,
    });
    const expectedIds = [
      "win_rate", "stage_conversion", "pipeline_coverage", "sales_cycle",
      "forecast_accuracy", "quota_attainment", "avg_deal_size",
      "arr_mrr", "nrr", "grr", "cac_payback", "magic_number",
      "cac", "cltv", "ltv_cac", "churn", "health_score", "revenue_per_rep",
    ];
    expect(Object.keys(results).sort()).toEqual(expectedIds.sort());
    for (const id of expectedIds) {
      const r = results[id];
      if (r.available) {
        expect(r.value).not.toBeNull();
        expect(r.display).not.toBe("N/D");
      } else {
        expect(r.reason).toBeTruthy();
      }
    }
  });

  it("win rate is between 0 and 1", () => {
    const results = computeAll(deals, revenue);
    expect(results.win_rate.available).toBe(true);
    expect(results.win_rate.value).toBeGreaterThanOrEqual(0);
    expect(results.win_rate.value).toBeLessThanOrEqual(1);
  });

  it("computes funnel KPIs with deals only", () => {
    const results = computeAll(deals, null, { remainingQuota: 100000 });
    expect(results.win_rate.available).toBe(true);
    expect(results.avg_deal_size.available).toBe(true);
    expect(results.arr_mrr.available).toBe(false);
    expect(results.nrr.available).toBe(false);
  });

  it("computes recurring-revenue KPIs with revenue only", () => {
    const results = computeAll(null, revenue);
    expect(results.arr_mrr.available).toBe(true);
    expect(results.win_rate.available).toBe(false);
  });

  it("missing-data KPIs carry a translated reason instead of disappearing", () => {
    const results = computeAll(deals, revenue);
    expect(results.pipeline_coverage.available).toBe(false);
    expect(results.pipeline_coverage.reason?.toLowerCase()).toContain("meta");
  });
});

describe("computeAll with no data", () => {
  it("returns every KPI unavailable with a reason", () => {
    const results = computeAll(null, null);
    for (const [id, r] of Object.entries(results)) {
      expect(r.available, id).toBe(false);
      expect(r.reason, id).toBeTruthy();
    }
  });
});
