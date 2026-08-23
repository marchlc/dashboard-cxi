"""Static page skeleton — dynamic sections are filled in by callbacks."""

from __future__ import annotations

import dash_bootstrap_components as dbc
from dash import dcc, html

UPLOAD_STYLE = {
    "width": "100%",
    "minHeight": "140px",
    "lineHeight": "1.4",
    "borderWidth": "2px",
    "borderStyle": "dashed",
    "borderRadius": "12px",
    "borderColor": "#94a3b8",
    "textAlign": "center",
    "display": "flex",
    "flexDirection": "column",
    "alignItems": "center",
    "justifyContent": "center",
    "padding": "24px",
    "cursor": "pointer",
}


def serve_layout():
    return dbc.Container(
        fluid=True,
        className="py-4",
        style={"maxWidth": "1200px"},
        children=[
            html.Div(
                [
                    html.H2("RevOps KPI Dashboard", className="mb-1"),
                    html.P(
                        "Envie a planilha do Excel já tratada (dados de negócios/funil e, se houver, "
                        "de receita recorrente) e o app calcula e traduz os principais KPIs de RevOps "
                        "automaticamente. Quando algum KPI não puder ser calculado com os dados enviados, "
                        "o card explica o conceito, a fórmula e o que falta para calculá-lo.",
                        className="text-muted",
                    ),
                ],
                className="mb-4",
            ),
            dbc.Card(
                dbc.CardBody(
                    [
                        dcc.Upload(
                            id="upload-data",
                            children=html.Div(
                                [
                                    html.Div("📊", style={"fontSize": "28px"}),
                                    html.Div(
                                        ["Arraste o arquivo aqui ou ", html.A("selecione um arquivo")],
                                        className="mt-1",
                                    ),
                                    html.Div(
                                        ".xlsx, .xls ou .csv — uma linha de cabeçalho, sem células mescladas",
                                        className="text-muted small mt-1",
                                    ),
                                ]
                            ),
                            style=UPLOAD_STYLE,
                            multiple=False,
                        ),
                        html.Div(id="upload-feedback", className="mt-3"),
                    ]
                ),
                className="shadow-sm",
            ),
            dcc.Store(id="store-sheets"),
            dcc.Store(id="store-results"),
            html.Div(id="config-section"),
            html.Div(id="dashboard-section"),
        ],
    )
