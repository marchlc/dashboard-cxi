"""Generates a synthetic RevOps workbook for manual testing / demos.

Run directly: ``python -m revops_app.tests.sample_data`` writes
``sample_revops_data.xlsx`` at the repo root with a "Deals" sheet
(sales funnel) and a "Revenue" sheet (monthly MRR per customer),
loosely modeled on a typical CRM + billing-system export.
"""

from __future__ import annotations

import os
import random
from datetime import datetime, timedelta

import numpy as np
import pandas as pd

random.seed(42)
np.random.seed(42)

STAGES = ["Lead", "SQL", "Discovery", "Proposal", "Negotiation", "Closed Won", "Closed Lost"]
REPS = ["Ana Souza", "Bruno Lima", "Carla Dias", "Diego Alves"]


def build_deals(n=260) -> pd.DataFrame:
    rows = []
    start = datetime(2025, 1, 1)
    for i in range(n):
        created = start + timedelta(days=random.randint(0, 210))
        stage_roll = random.random()
        if stage_roll < 0.35:
            stage = "Closed Won"
        elif stage_roll < 0.55:
            stage = "Closed Lost"
        else:
            stage = random.choices(
                ["Lead", "SQL", "Discovery", "Proposal", "Negotiation"],
                weights=[35, 25, 18, 12, 10],
            )[0]
        is_closed = stage in ("Closed Won", "Closed Lost")
        close_date = created + timedelta(days=random.randint(5, 90)) if is_closed else None
        amount = round(np.random.lognormal(mean=8.7, sigma=0.5), 2)
        rows.append({
            "Deal ID": f"D-{1000+i}",
            "Deal Name": f"Oportunidade {1000+i}",
            "Stage": stage,
            "Amount": amount,
            "Forecast Amount": round(amount * random.uniform(0.85, 1.15), 2),
            "Created Date": created.strftime("%Y-%m-%d"),
            "Close Date": close_date.strftime("%Y-%m-%d") if close_date else None,
            "Owner": random.choice(REPS),
            "Quota": 180000,
        })
    return pd.DataFrame(rows)


def build_revenue(n_customers=60, n_months=6) -> pd.DataFrame:
    rows = []
    months = pd.date_range("2025-01-01", periods=n_months, freq="MS")
    base_mrr = {f"C-{100+i}": round(np.random.lognormal(mean=6.5, sigma=0.4), 2) for i in range(n_customers)}
    churned_at = {}
    for cust, mrr in base_mrr.items():
        if random.random() < 0.15:
            churned_at[cust] = random.randint(1, n_months - 1)

    for cust, base in base_mrr.items():
        mrr = base
        for m_idx, month in enumerate(months):
            if cust in churned_at and m_idx >= churned_at[cust]:
                mrr_val = 0.0
            else:
                drift = random.uniform(-0.03, 0.06)
                mrr = max(mrr * (1 + drift), 0)
                mrr_val = round(mrr, 2)
            rows.append({
                "Customer ID": cust,
                "Month": month.strftime("%Y-%m-%d"),
                "MRR": mrr_val,
                "Churned": mrr_val == 0.0,
                "New Customer": m_idx == 0,
                "Marketing Spend": round(random.uniform(8000, 15000), 2) if m_idx == n_months - 1 else None,
                "Sales Spend": round(random.uniform(12000, 20000), 2) if m_idx == n_months - 1 else None,
            })
    return pd.DataFrame(rows)


def main():
    out_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                             "sample_revops_data.xlsx")
    deals = build_deals()
    revenue = build_revenue()
    with pd.ExcelWriter(out_path, engine="openpyxl") as writer:
        deals.to_excel(writer, sheet_name="Deals", index=False)
        revenue.to_excel(writer, sheet_name="Revenue", index=False)
    print(f"Sample workbook written to: {out_path}")


if __name__ == "__main__":
    main()
