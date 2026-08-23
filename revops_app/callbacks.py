"""Wires the upload -> configuration -> dashboard flow together."""

from __future__ import annotations

from typing import Dict, Optional

import dash_bootstrap_components as dbc
from dash import Input, Output, State, dcc, html, no_update

from . import data_io, kpi_engine as ke
from .cards import category_section
from .kpi_definitions import CATEGORY_SUBTITLES, kpis_by_category

NONE_OPTION = "__none__"


def _sheet_options(sheet_names):
    return [{"label": s, "value": s} for s in sheet_names] + [{"label": "Nenhuma", "value": NONE_OPTION}]


def _guess_roles(sheets: Dict[str, "pd.DataFrame"]):
    deals_guess, revenue_guess = NONE_OPTION, NONE_OPTION
    for name, df in sheets.items():
        role = ke.classify_sheet(df)
        if role == "deals" and deals_guess == NONE_OPTION:
            deals_guess = name
        elif role == "revenue" and revenue_guess == NONE_OPTION:
            revenue_guess = name
    if deals_guess == NONE_OPTION and revenue_guess == NONE_OPTION and sheets:
        deals_guess = next(iter(sheets))
    return deals_guess, revenue_guess


def register_callbacks(app):
    @app.callback(
        Output("store-sheets", "data"),
        Output("upload-feedback", "children"),
        Output("config-section", "children"),
        Output("dashboard-section", "children"),
        Input("upload-data", "contents"),
        State("upload-data", "filename"),
        prevent_initial_call=True,
    )
    def on_upload(contents, filename):
        if not contents:
            return no_update, no_update, no_update, no_update
        try:
            sheets = data_io.parse_upload(contents, filename)
        except Exception as exc:  # noqa: BLE001 — surface any parsing error to the user
            return None, dbc.Alert(str(exc), color="danger"), None, None

        deals_guess, revenue_guess = _guess_roles(sheets)
        n_rows = sum(len(df) for df in sheets.values())
        feedback = dbc.Alert(
            f"Arquivo '{filename}' carregado: {len(sheets)} planilha(s), {n_rows} linhas no total. "
            "Confira o mapeamento abaixo e clique em \"Gerar dashboard\".",
            color="success",
        )
        config = _build_config_section(list(sheets.keys()), deals_guess, revenue_guess)
        return data_io.sheets_to_store(sheets), feedback, config, None

    @app.callback(
        Output("dashboard-section", "children", allow_duplicate=True),
        Input("btn-generate", "n_clicks"),
        State("store-sheets", "data"),
        State("dropdown-sheet-deals", "value"),
        State("dropdown-sheet-revenue", "value"),
        State("input-remaining-quota", "value"),
        State("input-cac", "value"),
        State("input-marketing-spend", "value"),
        State("input-sales-spend", "value"),
        State("input-sm-spend-prev", "value"),
        State("input-gross-margin", "value"),
        prevent_initial_call=True,
    )
    def on_generate(n_clicks, store_data, deals_sheet, revenue_sheet, remaining_quota,
                     cac, marketing_spend, sales_spend, sm_spend_prev, gross_margin_pct):
        if not n_clicks or not store_data:
            return no_update

        deals_df = data_io.store_to_df(store_data, deals_sheet) if deals_sheet and deals_sheet != NONE_OPTION else None
        revenue_df = data_io.store_to_df(store_data, revenue_sheet) if revenue_sheet and revenue_sheet != NONE_OPTION else None

        inputs = {
            "remaining_quota": remaining_quota,
            "cac": cac,
            "marketing_spend": marketing_spend,
            "sales_spend": sales_spend,
            "sm_spend_prev": sm_spend_prev,
            "gross_margin": (gross_margin_pct / 100.0) if gross_margin_pct else None,
        }
        results = ke.compute_all(deals_df, revenue_df, inputs=inputs)
        grouped = kpis_by_category()

        detection = ke.detection_summary(deals_df, revenue_df)
        sections = [_detection_panel(detection)]
        for category, defs in grouped.items():
            if not defs:
                continue
            sections.append(category_section(category, CATEGORY_SUBTITLES[category], defs, results))
        return html.Div(sections)


def _build_config_section(sheet_names, deals_guess, revenue_guess):
    options = _sheet_options(sheet_names)
    return dbc.Card(
        dbc.CardBody(
            [
                html.H5("Configuração dos dados", className="mb-3"),
                dbc.Row(
                    [
                        dbc.Col(
                            [
                                dbc.Label("Planilha de negócios / funil (deals)"),
                                dcc.Dropdown(id="dropdown-sheet-deals", options=options, value=deals_guess, clearable=False),
                            ],
                            md=6,
                        ),
                        dbc.Col(
                            [
                                dbc.Label("Planilha de receita recorrente (opcional)"),
                                dcc.Dropdown(id="dropdown-sheet-revenue", options=options, value=revenue_guess, clearable=False),
                            ],
                            md=6,
                        ),
                    ],
                    className="mb-3",
                ),
                dbc.Accordion(
                    [
                        dbc.AccordionItem(
                            _optional_inputs_form(),
                            title="Parâmetros opcionais (usados quando não vêm na planilha)",
                        )
                    ],
                    start_collapsed=True,
                    className="mb-3",
                ),
                dbc.Button("Gerar dashboard", id="btn-generate", color="primary"),
            ]
        ),
        className="shadow-sm mt-3",
    )


def _optional_input(label, input_id, placeholder):
    return dbc.Col(
        [
            dbc.Label(label, className="small"),
            dbc.Input(id=input_id, type="number", placeholder=placeholder, min=0),
        ],
        md=4,
        className="mb-2",
    )


def _optional_inputs_form():
    return dbc.Row(
        [
            _optional_input("Meta de vendas restante no período (R$)", "input-remaining-quota", "ex: 200000"),
            _optional_input("CAC já calculado (R$)", "input-cac", "ex: 900"),
            _optional_input("Investimento em Marketing no período (R$)", "input-marketing-spend", "ex: 15000"),
            _optional_input("Investimento em Vendas no período (R$)", "input-sales-spend", "ex: 20000"),
            _optional_input("Investimento em Vendas & Marketing do período anterior (R$)", "input-sm-spend-prev", "ex: 100000"),
            _optional_input("Margem bruta (%)", "input-gross-margin", "ex: 80"),
        ]
    )


def _detection_panel(detection: dict):
    def _fields_list(fields: dict):
        if not fields:
            return html.Span("nenhuma coluna reconhecida", className="text-muted")
        return html.Span(", ".join(f"{k} → {v}" for k, v in fields.items()))

    return dbc.Accordion(
        [
            dbc.AccordionItem(
                [
                    html.P([html.B("Negócios/funil: "), f"{detection['deals_rows']} linhas — "], className="mb-1"),
                    html.P(_fields_list(detection["deals_fields"]), className="small mb-3"),
                    html.P([html.B("Receita recorrente: "), f"{detection['revenue_rows']} linhas",
                             " (série temporal detectada)" if detection["revenue_is_timeseries"] else "", " — "],
                            className="mb-1"),
                    html.P(_fields_list(detection["revenue_fields"]), className="small mb-0"),
                ],
                title="Como o app interpretou suas colunas",
            )
        ],
        start_collapsed=True,
        className="mb-3",
    )
