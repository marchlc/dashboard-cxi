"""Renders a single KPI as a Bootstrap card (value + chart, or explanation)."""

from __future__ import annotations

from typing import Any, Dict

import dash_bootstrap_components as dbc
from dash import dash_table, dcc, html

from .figures import build_figure
from .kpi_engine import KPIResult


def _table(rows, columns_map: Dict[str, str], max_rows: int = 6):
    if not rows:
        return None
    rows = rows[:max_rows]
    cols = [{"name": columns_map.get(k, k), "id": k} for k in rows[0].keys() if k in columns_map]
    return dash_table.DataTable(
        data=rows,
        columns=cols,
        style_as_list_view=True,
        style_cell={"fontSize": 13, "padding": "4px 8px", "fontFamily": "inherit"},
        style_header={"fontWeight": "600", "backgroundColor": "#f1f5f9"},
    )


TABLE_COLUMNS = {
    "quota_attainment": {"owner": "Vendedor", "won": "Vendido", "quota": "Meta", "attainment": "Atingimento"},
    "revenue_per_rep": {"owner": "Vendedor", "revenue": "Receita"},
}


def kpi_card(defn: Dict[str, Any], result: KPIResult) -> dbc.Col:
    header = html.Div(
        [
            html.Span(defn["name"], className="fw-semibold"),
            html.Span(
                " OK" if result.available else " sem dados",
                className=f"badge ms-2 {'bg-success' if result.available else 'bg-secondary'}",
                style={"fontSize": "10px", "verticalAlign": "middle"},
            ),
        ],
        className="d-flex align-items-center justify-content-between mb-2",
    )

    body_children = [header]

    if result.available:
        body_children.append(html.H3(result.display, className="mb-2"))
        body_children.append(html.P(defn["description"], className="small text-muted mb-1"))
        if result.note:
            body_children.append(html.P(result.note, className="small fst-italic text-warning-emphasis mb-2"))
        fig = build_figure(result.chart)
        if fig is not None:
            body_children.append(dcc.Graph(figure=fig, config={"displayModeBar": False}))
        elif result.table:
            cols_map = TABLE_COLUMNS.get(defn["id"])
            if cols_map:
                tbl = _table(result.table, cols_map)
                if tbl is not None:
                    body_children.append(tbl)
    else:
        body_children.append(html.Div("Dado insuficiente", className="badge bg-light text-dark border mb-2"))
        body_children.append(html.P(defn["description"], className="small mb-1"))
        body_children.append(html.P(f"Fórmula: {defn['formula']}", className="small text-muted mb-1"))
        body_children.append(html.P(result.reason, className="small text-danger mb-0"))

    return dbc.Col(
        dbc.Card(dbc.CardBody(body_children), className="h-100 shadow-sm kpi-card"),
        md=4,
        className="mb-4",
    )


def category_section(category: str, subtitle: str, definitions, results: Dict[str, KPIResult]):
    cards = [kpi_card(d, results[d["id"]]) for d in definitions]
    n_available = sum(1 for d in definitions if results[d["id"]].available)
    return html.Div(
        [
            html.Div(
                [
                    html.H4(category, className="mb-0"),
                    html.Span(f"{n_available}/{len(definitions)} calculados", className="text-muted small"),
                ],
                className="d-flex align-items-baseline justify-content-between mt-4",
            ),
            html.P(subtitle, className="text-muted mb-3"),
            dbc.Row(cards),
        ]
    )
