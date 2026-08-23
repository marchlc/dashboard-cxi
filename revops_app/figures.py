"""Turns kpi_engine chart specs into Plotly figures."""

from __future__ import annotations

from typing import Any, Dict, Optional

import pandas as pd
import plotly.graph_objects as go

TEMPLATE = "plotly_white"
ACCENT = "#2563eb"


def build_figure(chart_spec: Optional[Dict[str, Any]]) -> Optional[go.Figure]:
    if not chart_spec:
        return None
    data = chart_spec.get("data") or []
    if not data:
        return None
    ctype = chart_spec.get("type")

    if ctype == "funnel":
        df = pd.DataFrame(data)
        fig = go.Figure(
            go.Funnel(
                y=df["stage"],
                x=df["count"],
                textinfo="value+percent initial",
                marker={"color": ACCENT},
            )
        )
        fig.update_layout(template=TEMPLATE, margin=dict(l=10, r=10, t=10, b=10), height=320)
        return fig

    if ctype == "trend":
        df = pd.DataFrame(data)
        fig = go.Figure(
            go.Scatter(
                x=df["period"].astype(str), y=df["value"], mode="lines+markers",
                line=dict(color=ACCENT, width=3), marker=dict(size=7),
            )
        )
        # Periods are discrete labels (e.g. "2025-02"), not a continuous date
        # axis, so force categorical ticks instead of Plotly's date auto-detection.
        fig.update_xaxes(type="category")
        fig.update_layout(template=TEMPLATE, margin=dict(l=10, r=10, t=10, b=10), height=240)
        return fig

    return None
