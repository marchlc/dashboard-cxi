"""Lightweight sanity checks for kpi_engine (run with plain ``python``)."""

from __future__ import annotations

import os
import sys
import unittest

import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from revops_app import kpi_engine as ke  # noqa: E402


SAMPLE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                            "sample_revops_data.xlsx")


class TestColumnDetection(unittest.TestCase):
    def test_detects_deal_fields(self):
        df = pd.DataFrame({"Deal Amount": [1], "Sales Stage": ["Lead"], "Close Date": ["2024-01-01"]})
        fields = ke.detect_fields(df)
        self.assertIn("amount", fields)
        self.assertIn("stage", fields)
        self.assertIn("close_date", fields)

    def test_coerce_numeric_handles_currency_and_pct(self):
        s = pd.Series(["R$ 1.234,56", "$2,345.67", "87%", None])
        out = ke.coerce_numeric(s)
        self.assertAlmostEqual(out.iloc[0], 1234.56, places=2)
        self.assertAlmostEqual(out.iloc[1], 2345.67, places=2)
        self.assertAlmostEqual(out.iloc[2], 0.87, places=2)
        self.assertTrue(pd.isna(out.iloc[3]))


class TestStageOrder(unittest.TestCase):
    def test_infers_reasonable_order(self):
        stages = pd.Series(["Lead"] * 50 + ["Proposal"] * 20 + ["Closed Won"] * 10 + ["Closed Lost"] * 15)
        order = ke.infer_stage_order(stages)
        self.assertLess(order.index("Lead"), order.index("Proposal"))
        self.assertEqual(order[-1], "Closed Won")
        self.assertNotIn("Closed Lost", order)


@unittest.skipUnless(os.path.exists(SAMPLE_PATH), "sample workbook not generated")
class TestComputeAllOnSampleWorkbook(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        xls = pd.ExcelFile(SAMPLE_PATH)
        cls.deals = pd.read_excel(xls, sheet_name="Deals")
        cls.revenue = pd.read_excel(xls, sheet_name="Revenue")

    def test_compute_all_runs_without_error(self):
        results = ke.compute_all(self.deals, self.revenue, inputs={
            "remaining_quota": 200000, "cac": 900, "gross_margin": 0.8,
            "sm_spend_prev": 100000,
        })
        expected_ids = {
            "win_rate", "stage_conversion", "pipeline_coverage", "sales_cycle",
            "forecast_accuracy", "quota_attainment", "avg_deal_size",
            "arr_mrr", "nrr", "grr", "cac_payback", "magic_number",
            "cac", "cltv", "ltv_cac", "churn", "health_score", "revenue_per_rep",
        }
        self.assertEqual(set(results.keys()), expected_ids)
        for kpi_id, res in results.items():
            with self.subTest(kpi=kpi_id):
                self.assertIsInstance(res.available, bool)
                if res.available:
                    self.assertIsNotNone(res.value)
                    self.assertNotEqual(res.display, "N/D")
                else:
                    self.assertIsNotNone(res.reason)

    def test_win_rate_is_between_0_and_1(self):
        results = ke.compute_all(self.deals, self.revenue)
        wr = results["win_rate"]
        self.assertTrue(wr.available)
        self.assertGreaterEqual(wr.value, 0)
        self.assertLessEqual(wr.value, 1)

    def test_deals_only_still_computes_funnel_kpis(self):
        results = ke.compute_all(self.deals, None, inputs={"remaining_quota": 100000})
        self.assertTrue(results["win_rate"].available)
        self.assertTrue(results["avg_deal_size"].available)
        self.assertFalse(results["arr_mrr"].available)
        self.assertFalse(results["nrr"].available)

    def test_revenue_only_still_computes_recurring_kpis(self):
        results = ke.compute_all(None, self.revenue)
        self.assertTrue(results["arr_mrr"].available)
        self.assertFalse(results["win_rate"].available)

    def test_missing_data_kpis_carry_translated_reason(self):
        results = ke.compute_all(self.deals, self.revenue)  # no manual inputs
        pc = results["pipeline_coverage"]
        self.assertFalse(pc.available)
        self.assertIn("meta", pc.reason.lower())


class TestEmptyInputs(unittest.TestCase):
    def test_compute_all_with_no_data_returns_all_unavailable_with_reasons(self):
        results = ke.compute_all(None, None)
        for kpi_id, res in results.items():
            self.assertFalse(res.available, kpi_id)
            self.assertTrue(res.reason)


if __name__ == "__main__":
    unittest.main()
