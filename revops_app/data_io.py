"""Turn a dcc.Upload payload into pandas DataFrames (and back for dcc.Store)."""

from __future__ import annotations

import base64
import io
from typing import Dict

import pandas as pd

SUPPORTED_EXTENSIONS = (".xlsx", ".xls", ".xlsm", ".csv", ".tsv")


def parse_upload(contents: str, filename: str) -> Dict[str, pd.DataFrame]:
    """Decode a dcc.Upload ``contents`` string into ``{sheet_name: DataFrame}``."""
    if not contents or "," not in contents:
        raise ValueError("Não foi possível ler o arquivo enviado.")
    _, content_string = contents.split(",", 1)
    decoded = base64.b64decode(content_string)
    name = (filename or "").lower()

    if name.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(decoded))
        return {"Planilha": df}
    if name.endswith(".tsv"):
        df = pd.read_csv(io.BytesIO(decoded), sep="\t")
        return {"Planilha": df}
    if name.endswith((".xlsx", ".xls", ".xlsm")):
        xls = pd.ExcelFile(io.BytesIO(decoded))
        sheets = {}
        for sheet in xls.sheet_names:
            df = pd.read_excel(xls, sheet_name=sheet)
            if not df.empty and len(df.columns) > 0:
                sheets[sheet] = df
        if not sheets:
            raise ValueError("A planilha enviada não contém dados.")
        return sheets

    raise ValueError(
        "Formato de arquivo não suportado. Envie um arquivo .xlsx, .xls ou .csv já "
        "tratado no Excel (sem células mescladas, com uma linha de cabeçalho)."
    )


def sheets_to_store(sheets: Dict[str, pd.DataFrame]) -> Dict[str, str]:
    """Serialize dataframes to JSON strings suitable for dcc.Store."""
    return {name: df.to_json(orient="split", date_format="iso") for name, df in sheets.items()}


def store_to_df(store_data: Dict[str, str], sheet_name: str) -> pd.DataFrame:
    if not store_data or sheet_name not in store_data:
        return pd.DataFrame()
    return pd.read_json(io.StringIO(store_data[sheet_name]), orient="split")
