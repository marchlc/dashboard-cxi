"""Core RevOps KPI engine.

This module is intentionally framework-agnostic (no Dash/Plotly imports)
so it can be unit tested and reused outside the dashboard.

Given one or two "cleaned" tables coming from an Excel upload:

- ``deals_df``    -> one row per deal/opportunity (sales funnel data)
- ``revenue_df``  -> one row per customer (snapshot) or per
                     customer/period (recurring-revenue data)

it tries to auto-detect the relevant columns using a synonym dictionary
(English + Portuguese) and computes every KPI requested by the RevOps
dashboard spec. Every KPI is returned as a :class:`KPIResult`: when the
source data does not contain what is needed to compute a given KPI, the
engine still returns the KPI's definition/formula translated to pt-BR so
the dashboard can *explain* the metric instead of silently dropping it.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Sequence

import numpy as np
import pandas as pd


# --------------------------------------------------------------------------
# Text / value normalization helpers
# --------------------------------------------------------------------------

def normalize_text(value: Any) -> str:
    """Lowercase, strip accents and collapse punctuation/whitespace."""
    s = "" if value is None else str(value)
    s = s.strip().lower()
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")
    s = re.sub(r"[^a-z0-9]+", " ", s).strip()
    return s


def coerce_numeric(series: pd.Series) -> pd.Series:
    """Best-effort conversion of a messy column to float.

    Handles values such as 'R$ 12.345,67', '$12,345.67', '87%', '87,5%'.
    """
    if pd.api.types.is_numeric_dtype(series):
        return pd.to_numeric(series, errors="coerce")

    def _clean(v):
        if v is None or (isinstance(v, float) and np.isnan(v)):
            return np.nan
        s = str(v).strip()
        if s == "" or s.lower() in {"nan", "none", "n/a", "-"}:
            return np.nan
        is_pct = "%" in s
        s = re.sub(r"[^0-9,.\-]", "", s)
        if s in {"", "-"}:
            return np.nan
        # Disambiguate thousands/decimal separators.
        if "," in s and "." in s:
            if s.rfind(",") > s.rfind("."):
                s = s.replace(".", "").replace(",", ".")
            else:
                s = s.replace(",", "")
        elif "," in s:
            # '1234,56' -> decimal comma; '1,234' -> thousands sep.
            if len(s.split(",")[-1]) == 2:
                s = s.replace(",", ".")
            else:
                s = s.replace(",", "")
        try:
            val = float(s)
        except ValueError:
            return np.nan
        return val / 100.0 if is_pct else val

    out = series.apply(_clean)
    return pd.to_numeric(out, errors="coerce")


def coerce_datetime(series: pd.Series) -> pd.Series:
    return pd.to_datetime(series, errors="coerce", dayfirst=False)


TRUE_TOKENS = {
    "true", "1", "yes", "y", "sim", "s", "won", "ganho", "fechado ganho",
    "closed won", "churned", "cancelado", "cancelled", "canceled", "true ",
    "verdadeiro",
}
FALSE_TOKENS = {
    "false", "0", "no", "n", "nao", "não", "lost", "perdido",
    "fechado perdido", "closed lost", "falso", "aberto", "open",
}


def coerce_bool(series: pd.Series) -> pd.Series:
    def _map(v):
        if isinstance(v, (bool, np.bool_)):
            return bool(v)
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            if np.isnan(v):
                return np.nan
            return bool(v)
        n = normalize_text(v)
        if n in TRUE_TOKENS:
            return True
        if n in FALSE_TOKENS:
            return False
        return np.nan

    return series.apply(_map)


# --------------------------------------------------------------------------
# Column detection
# --------------------------------------------------------------------------

# field -> list of synonyms (normalized matching is applied at runtime)
FIELD_SYNONYMS: Dict[str, List[str]] = {
    # --- deals / pipeline ---
    "deal_id": ["deal id", "opportunity id", "id do negocio", "id da oportunidade", "deal number", "opp id"],
    "deal_name": ["deal name", "opportunity name", "nome do negocio", "negocio", "opportunity"],
    "stage": ["stage", "deal stage", "sales stage", "etapa", "fase", "estagio", "funil", "pipeline stage"],
    "amount": ["amount", "deal value", "deal amount", "value", "valor", "valor do negocio",
               "contract value", "valor do contrato", "total value", "deal size"],
    "created_date": ["created date", "create date", "creation date", "data de criacao",
                      "data criacao", "opened date", "deal created date", "data de abertura"],
    "close_date": ["close date", "closed date", "data de fechamento", "data fechamento",
                    "expected close date", "actual close date", "data de encerramento"],
    "status": ["status", "deal status", "stage status", "resultado", "situacao"],
    "is_won": ["won", "is won", "ganho", "fechado ganho", "closed won", "deal won"],
    "is_lost": ["lost", "is lost", "perdido", "fechado perdido", "closed lost", "deal lost"],
    "owner": ["owner", "sales rep", "rep", "vendedor", "responsavel", "account executive",
              "ae", "consultant", "sales consultant", "closer", "salesperson"],
    "forecast_amount": ["forecast", "forecast amount", "previsto", "valor previsto", "forecasted amount"],
    "quota": ["quota", "meta", "target", "goal", "sales quota", "meta individual", "meta de vendas"],
    # --- customers / recurring revenue ---
    "customer_id": ["customer id", "account id", "id do cliente", "cliente id", "client id"],
    "customer_name": ["customer", "customer name", "account", "cliente", "conta", "company", "empresa"],
    "period": ["period", "month", "mes", "mês", "reference month", "data", "date", "snapshot date",
               "competencia", "competência"],
    "mrr": ["mrr", "monthly recurring revenue", "receita recorrente mensal"],
    "arr": ["arr", "annual recurring revenue", "receita recorrente anual"],
    "contract_start": ["contract start", "start date", "data de inicio", "inicio do contrato",
                        "customer since", "signup date"],
    "contract_end": ["contract end", "end date", "renewal date", "data de termino",
                      "data de renovacao", "fim do contrato"],
    "churn_date": ["churn date", "cancel date", "cancellation date", "data de cancelamento", "data de churn"],
    "churned": ["churned", "cancelled", "canceled", "churn", "cancelado", "is churned"],
    "expansion": ["expansion", "upsell", "expansao", "upgrade", "expansion mrr", "expansion revenue"],
    "contraction": ["contraction", "downgrade", "downsell", "reducao", "contraction mrr"],
    "new_mrr": ["new mrr", "new business mrr", "mrr novo"],
    "marketing_spend": ["marketing spend", "marketing cost", "gasto marketing",
                         "investimento marketing", "marketing investment"],
    "sales_spend": ["sales spend", "sales cost", "gasto vendas", "investimento vendas",
                     "sales investment", "sales  marketing spend", "sales and marketing spend",
                     "s m spend", "sm spend"],
    "segment": ["segment", "segmento", "plan", "plano", "tier"],
    "new_customer": ["new customer", "novo cliente", "is new", "new logo", "new business"],
    "gross_margin": ["gross margin", "margem bruta", "margin", "margem"],
    "purchase_count": ["orders", "purchases", "pedidos", "compras", "transactions", "num orders",
                        "numero de pedidos", "order count"],
    "health_score": ["health score", "score de saude", "customer health", "csat", "nps"],
    "last_activity_date": ["last activity", "last activity date", "ultima atividade", "last login",
                            "last order date", "ultima compra", "data da ultima compra"],
}

DEAL_FIELD_HINTS = {"stage", "amount", "close_date", "created_date", "status", "is_won", "is_lost", "owner"}
REVENUE_FIELD_HINTS = {"mrr", "arr", "customer_id", "customer_name", "churned", "churn_date", "contract_start"}


def _score_match(col_norm: str, syn_norm: str) -> int:
    if col_norm == syn_norm:
        return 100
    if col_norm.startswith(syn_norm) or col_norm.endswith(syn_norm):
        return 80
    if syn_norm in col_norm:
        return 60
    # token overlap fallback
    col_tokens = set(col_norm.split())
    syn_tokens = set(syn_norm.split())
    if syn_tokens and syn_tokens.issubset(col_tokens):
        return 55
    return 0


def detect_fields(df: pd.DataFrame, fields: Optional[Sequence[str]] = None) -> Dict[str, str]:
    """Guess which dataframe column corresponds to each canonical field.

    Returns a mapping ``field -> column name`` for every field that could
    be matched with reasonable confidence. A column can only be assigned
    to one field (best score wins, ties broken by declaration order).
    """
    fields = list(fields) if fields is not None else list(FIELD_SYNONYMS.keys())
    col_norms = {col: normalize_text(col) for col in df.columns}

    candidates: List[tuple] = []  # (score, field, column)
    for f in fields:
        for syn in FIELD_SYNONYMS.get(f, []):
            syn_norm = normalize_text(syn)
            for col, col_norm in col_norms.items():
                score = _score_match(col_norm, syn_norm)
                if score:
                    candidates.append((score, f, col))

    candidates.sort(key=lambda t: -t[0])
    mapping: Dict[str, str] = {}
    used_cols = set()
    for score, f, col in candidates:
        if f in mapping or col in used_cols:
            continue
        mapping[f] = col
        used_cols.add(col)
    return mapping


def classify_sheet(df: pd.DataFrame) -> str:
    """Return 'deals', 'revenue' or 'unknown' for a raw sheet."""
    detected = set(detect_fields(df).keys())
    deal_score = len(detected & DEAL_FIELD_HINTS)
    revenue_score = len(detected & REVENUE_FIELD_HINTS)
    if deal_score == 0 and revenue_score == 0:
        return "unknown"
    return "deals" if deal_score >= revenue_score else "revenue"


# --------------------------------------------------------------------------
# Canonical sales-funnel stage ordering
# --------------------------------------------------------------------------

CANONICAL_STAGE_ORDER = [
    ["lead", "novo", "new"],
    ["mql", "marketing qualified"],
    ["contact", "contato", "contatado", "contacted"],
    ["sql", "sales qualified", "qualified", "qualificado"],
    ["discovery", "diagnostico", "diagnóstico", "descoberta"],
    ["meeting", "reuniao", "reunião", "demo", "demonstracao"],
    ["proposal", "proposta"],
    ["negotiation", "negociacao", "negociação"],
    ["contract", "contrato"],
    ["closed won", "won", "ganho", "fechado ganho"],
]


def infer_stage_order(stage_values: pd.Series) -> List[str]:
    """Order the distinct stage labels found in the data earliest -> latest.

    Known stage names (see ``CANONICAL_STAGE_ORDER``) are ranked first;
    unknown labels are appended ordered by descending row count (a wider
    funnel step usually holds more open deals), with anything containing
    "won" pinned to the end and "lost" excluded (lost is a terminal branch,
    not a funnel step).
    """
    counts = stage_values.dropna().value_counts()
    stages = list(counts.index)

    def canonical_rank(stage: str) -> Optional[int]:
        n = normalize_text(stage)
        for i, group in enumerate(CANONICAL_STAGE_ORDER):
            if any(g in n for g in group):
                return i
        return None

    lost = [s for s in stages if "lost" in normalize_text(s) or "perdid" in normalize_text(s)]
    remaining = [s for s in stages if s not in lost]

    known = [(canonical_rank(s), s) for s in remaining]
    ranked = sorted([k for k in known if k[0] is not None], key=lambda t: t[0])
    unranked = [s for r, s in known if r is None]
    unranked_sorted = sorted(unranked, key=lambda s: -counts[s])

    won = [s for s in unranked_sorted if "won" in normalize_text(s) or "ganho" in normalize_text(s)]
    unranked_sorted = [s for s in unranked_sorted if s not in won]

    ordered = [s for _, s in ranked if not ("won" in normalize_text(s) or "ganho" in normalize_text(s))]
    ordered_won = [s for _, s in ranked if ("won" in normalize_text(s) or "ganho" in normalize_text(s))]

    return ordered + unranked_sorted + ordered_won + won


# --------------------------------------------------------------------------
# KPI result container
# --------------------------------------------------------------------------

@dataclass
class KPIResult:
    kpi_id: str
    available: bool
    value: Optional[float] = None
    display: str = "N/D"
    reason: Optional[str] = None
    chart: Optional[Dict[str, Any]] = None
    table: Optional[List[Dict[str, Any]]] = None
    note: Optional[str] = None
    extra: Dict[str, Any] = field(default_factory=dict)


def _ok(kpi_id, value, display, chart=None, table=None, note=None, **extra) -> KPIResult:
    return KPIResult(kpi_id=kpi_id, available=True, value=value, display=display,
                      chart=chart, table=table, note=note, extra=extra)


def _na(kpi_id, reason) -> KPIResult:
    return KPIResult(kpi_id=kpi_id, available=False, reason=reason)


def fmt_pct(x: float, digits: int = 1) -> str:
    return f"{x * 100:.{digits}f}%"


def fmt_money(x: float) -> str:
    sign = "-" if x < 0 else ""
    x = abs(x)
    if x >= 1_000_000:
        return f"{sign}R$ {x/1_000_000:.2f}M"
    if x >= 1_000:
        return f"{sign}R$ {x/1_000:.1f}K"
    return f"{sign}R$ {x:.0f}"


def fmt_num(x: float) -> str:
    return f"{x:,.0f}".replace(",", ".")


def fmt_days(x: float) -> str:
    return f"{x:.0f} dias"


def fmt_months(x: float) -> str:
    return f"{x:.1f} meses"


def fmt_ratio(x: float) -> str:
    return f"{x:.1f}x"


# --------------------------------------------------------------------------
# Prepared table wrapper
# --------------------------------------------------------------------------

class DealsTable:
    """Deals dataframe with detected fields + coerced dtypes."""

    def __init__(self, df: Optional[pd.DataFrame]):
        self.raw = df
        self.fields: Dict[str, str] = {}
        self.df: Optional[pd.DataFrame] = None
        if df is None or df.empty:
            return
        self.fields = detect_fields(df, fields=list(DEAL_FIELD_HINTS | {
            "deal_id", "deal_name", "forecast_amount", "quota",
        }))
        work = df.copy()
        if "amount" in self.fields:
            work["_amount"] = coerce_numeric(work[self.fields["amount"]])
        if "forecast_amount" in self.fields:
            work["_forecast_amount"] = coerce_numeric(work[self.fields["forecast_amount"]])
        if "quota" in self.fields:
            work["_quota"] = coerce_numeric(work[self.fields["quota"]])
        if "created_date" in self.fields:
            work["_created_date"] = coerce_datetime(work[self.fields["created_date"]])
        if "close_date" in self.fields:
            work["_close_date"] = coerce_datetime(work[self.fields["close_date"]])
        if "stage" in self.fields:
            work["_stage"] = work[self.fields["stage"]].astype(str).str.strip()
        if "owner" in self.fields:
            work["_owner"] = work[self.fields["owner"]].astype(str).str.strip()

        work["_is_won"], work["_is_lost"] = self._won_lost_masks(work)
        self.df = work

    def _won_lost_masks(self, work: pd.DataFrame):
        n = len(work)
        won = pd.Series([np.nan] * n, index=work.index)
        lost = pd.Series([np.nan] * n, index=work.index)

        if "is_won" in self.fields:
            won = coerce_bool(work[self.fields["is_won"]])
        if "is_lost" in self.fields:
            lost = coerce_bool(work[self.fields["is_lost"]])

        status_col = self.fields.get("status") or self.fields.get("stage")
        if status_col is not None:
            norm = work[status_col].astype(str).map(normalize_text)
            won_from_status = norm.str.contains("won|ganho")
            lost_from_status = norm.str.contains("lost|perdid")
            won = won.where(won.notna(), won_from_status)
            lost = lost.where(lost.notna(), lost_from_status)

        won = won.fillna(False).astype(bool)
        lost = lost.fillna(False).astype(bool)
        return won, lost

    @property
    def has_data(self) -> bool:
        return self.df is not None and not self.df.empty

    def has(self, *fields: str) -> bool:
        return all(f in self.fields for f in fields)


class RevenueTable:
    """Customer / recurring-revenue dataframe with detected fields."""

    def __init__(self, df: Optional[pd.DataFrame]):
        self.raw = df
        self.fields: Dict[str, str] = {}
        self.df: Optional[pd.DataFrame] = None
        if df is None or df.empty:
            return
        self.fields = detect_fields(df, fields=list(REVENUE_FIELD_HINTS | {
            "period", "arr", "expansion", "contraction", "new_mrr", "segment",
            "new_customer", "gross_margin", "purchase_count", "health_score",
            "last_activity_date", "customer_name",
        }))
        work = df.copy()
        if "mrr" in self.fields:
            work["_mrr"] = coerce_numeric(work[self.fields["mrr"]])
        elif "arr" in self.fields:
            work["_mrr"] = coerce_numeric(work[self.fields["arr"]]) / 12.0
        if "arr" in self.fields:
            work["_arr"] = coerce_numeric(work[self.fields["arr"]])
        elif "_mrr" in work.columns:
            work["_arr"] = work["_mrr"] * 12.0
        if "period" in self.fields:
            work["_period"] = coerce_datetime(work[self.fields["period"]])
        if "churned" in self.fields:
            work["_churned"] = coerce_bool(work[self.fields["churned"]]).fillna(False)
        else:
            work["_churned"] = False
        if "churn_date" in self.fields:
            work["_churn_date"] = coerce_datetime(work[self.fields["churn_date"]])
            work["_churned"] = work["_churned"] | work["_churn_date"].notna()
        if "expansion" in self.fields:
            work["_expansion"] = coerce_numeric(work[self.fields["expansion"]]).fillna(0)
        if "contraction" in self.fields:
            work["_contraction"] = coerce_numeric(work[self.fields["contraction"]]).fillna(0)
        customer_col = self.fields.get("customer_id") or self.fields.get("customer_name")
        if customer_col is not None:
            work["_customer"] = work[customer_col].astype(str)
        self.df = work

    @property
    def has_data(self) -> bool:
        return self.df is not None and not self.df.empty

    def has(self, *fields: str) -> bool:
        return all(f in self.fields for f in fields)

    @property
    def is_timeseries(self) -> bool:
        return self.has_data and "_period" in self.df.columns and self.df["_period"].notna().sum() >= 2


# --------------------------------------------------------------------------
# Individual KPI calculators — Funil comercial
# --------------------------------------------------------------------------

def kpi_win_rate(d: DealsTable) -> KPIResult:
    if not d.has_data:
        return _na("win_rate", "Envie uma planilha de negócios/oportunidades (deals) para calcular.")
    won = d.df["_is_won"].sum()
    lost = d.df["_is_lost"].sum()
    closed = won + lost
    if closed == 0:
        return _na("win_rate", "Não há negócios marcados como ganhos ou perdidos nos dados enviados.")
    rate = won / closed
    return _ok("win_rate", rate, fmt_pct(rate), won=int(won), lost=int(lost))


def kpi_stage_conversion(d: DealsTable) -> KPIResult:
    if not d.has_data or not d.has("stage"):
        return _na("stage_conversion", "É necessária uma coluna de estágio/etapa do funil (ex: Stage).")
    order = infer_stage_order(d.df["_stage"])
    if len(order) < 2:
        return _na("stage_conversion", "Foram encontradas menos de duas etapas distintas no funil.")
    counts = d.df["_stage"].value_counts()
    cum_counts = []
    running = 0
    # cumulative count = deals that reached this stage or any later one
    for stage in reversed(order):
        running += counts.get(stage, 0)
        cum_counts.append(running)
    cum_counts = list(reversed(cum_counts))

    rows = []
    for i, stage in enumerate(order):
        conv = None
        if i > 0 and cum_counts[i - 1] > 0:
            conv = cum_counts[i] / cum_counts[i - 1]
        rows.append({"stage": stage, "count": int(cum_counts[i]),
                      "conversion_from_prev": conv})

    overall = cum_counts[-1] / cum_counts[0] if cum_counts[0] else None
    note = ("Estimativa baseada na etapa atual de cada negócio (não há histórico de "
            "transição entre etapas nos dados enviados).")
    return _ok("stage_conversion", overall, fmt_pct(overall) if overall is not None else "N/D",
                chart={"type": "funnel", "data": rows}, table=rows, note=note)


def kpi_pipeline_coverage(d: DealsTable, remaining_quota: Optional[float]) -> KPIResult:
    if not d.has_data or not d.has("amount"):
        return _na("pipeline_coverage", "É necessária uma coluna de valor do negócio (ex: Amount).")
    open_mask = ~(d.df["_is_won"] | d.df["_is_lost"])
    open_pipeline = d.df.loc[open_mask, "_amount"].sum()
    if not remaining_quota:
        return _na(
            "pipeline_coverage",
            "Informe a meta restante do período (campo opcional no formulário de upload) "
            "para calcular pipeline aberto ÷ meta restante.",
        )
    if remaining_quota <= 0:
        return _na("pipeline_coverage", "A meta restante informada deve ser maior que zero.")
    coverage = open_pipeline / remaining_quota
    return _ok("pipeline_coverage", coverage, fmt_ratio(coverage),
                open_pipeline=open_pipeline, remaining_quota=remaining_quota)


def kpi_sales_cycle(d: DealsTable) -> KPIResult:
    if not d.has_data or not d.has("created_date", "close_date"):
        return _na("sales_cycle", "São necessárias colunas de data de criação e de fechamento do negócio.")
    won = d.df[d.df["_is_won"]]
    valid = won.dropna(subset=["_created_date", "_close_date"])
    if valid.empty:
        return _na("sales_cycle", "Não há negócios ganhos com data de criação e de fechamento preenchidas.")
    days = (valid["_close_date"] - valid["_created_date"]).dt.days
    days = days[days >= 0]
    if days.empty:
        return _na("sales_cycle", "As datas de criação/fechamento encontradas são inconsistentes.")
    avg_days = days.mean()
    return _ok("sales_cycle", avg_days, fmt_days(avg_days), n_deals=int(days.shape[0]))


def kpi_forecast_accuracy(d: DealsTable) -> KPIResult:
    if not d.has_data or not d.has("forecast_amount", "amount"):
        return _na("forecast_accuracy",
                    "É necessária uma coluna de valor previsto/forecast além do valor do negócio.")
    closed = d.df[d.df["_is_won"] | d.df["_is_lost"]]
    forecast_total = closed["_forecast_amount"].sum()
    actual_total = closed.loc[d.df["_is_won"], "_amount"].sum() if not closed.empty else 0
    if not forecast_total:
        return _na("forecast_accuracy", "O total previsto (forecast) encontrado é zero.")
    accuracy = 1 - abs(forecast_total - actual_total) / forecast_total
    accuracy = max(accuracy, 0.0)
    return _ok("forecast_accuracy", accuracy, fmt_pct(accuracy),
                forecast_total=forecast_total, actual_total=actual_total)


def kpi_quota_attainment(d: DealsTable) -> KPIResult:
    if not d.has_data or not d.has("owner", "amount"):
        return _na("quota_attainment", "São necessárias colunas de responsável (rep) e valor do negócio.")
    won = d.df[d.df["_is_won"]]
    by_rep = won.groupby("_owner")["_amount"].sum()
    if not d.has("quota"):
        return _na(
            "quota_attainment",
            "É necessária uma coluna de meta (quota) por vendedor — ou lançamentos de meta por "
            "responsável — para calcular quantos reps bateram a meta.",
        )
    quota_by_rep = d.df.groupby("_owner")["_quota"].max()
    joined = pd.concat([by_rep.rename("won"), quota_by_rep.rename("quota")], axis=1).fillna(0)
    joined = joined[joined["quota"] > 0]
    if joined.empty:
        return _na("quota_attainment", "Não há metas (quota) maiores que zero associadas aos responsáveis.")
    hit = (joined["won"] >= joined["quota"]).sum()
    rate = hit / len(joined)
    table = [{"owner": idx, "won": fmt_money(row["won"]), "quota": fmt_money(row["quota"]),
              "attainment": fmt_pct(row["won"] / row["quota"]) if row["quota"] else "N/D"}
             for idx, row in joined.iterrows()]
    return _ok("quota_attainment", rate, fmt_pct(rate), table=table, reps_hit=int(hit), reps_total=len(joined))


def kpi_avg_deal_size(d: DealsTable) -> KPIResult:
    if not d.has_data or not d.has("amount"):
        return _na("avg_deal_size", "É necessária uma coluna de valor do negócio (ex: Amount).")
    won = d.df[d.df["_is_won"]]
    if won.empty:
        return _na("avg_deal_size", "Não há negócios marcados como ganhos nos dados enviados.")
    avg = won["_amount"].mean()
    return _ok("avg_deal_size", avg, fmt_money(avg), n_deals=int(won.shape[0]))


# --------------------------------------------------------------------------
# Individual KPI calculators — Receita recorrente (SaaS)
# --------------------------------------------------------------------------

def kpi_arr_mrr(r: RevenueTable) -> KPIResult:
    if not r.has_data or "_mrr" not in r.df.columns:
        return _na("arr_mrr", "Envie uma planilha de clientes/receita recorrente com MRR ou ARR.")
    if r.is_timeseries:
        latest_period = r.df["_period"].max()
        snapshot = r.df[r.df["_period"] == latest_period]
        trend = (r.df.dropna(subset=["_period"])
                 .groupby(pd.Grouper(key="_period", freq="MS"))["_mrr"].sum()
                 .reset_index())
        chart = {"type": "trend",
                 "data": [{"period": p.strftime("%Y-%m"), "value": v}
                          for p, v in zip(trend["_period"], trend["_mrr"])]}
    else:
        snapshot = r.df
        chart = None
    mrr_total = snapshot["_mrr"].sum()
    arr_total = mrr_total * 12
    return _ok("arr_mrr", arr_total, f"MRR {fmt_money(mrr_total)} · ARR {fmt_money(arr_total)}",
                chart=chart, mrr=mrr_total, arr=arr_total)


def _period_cohort_frames(r: RevenueTable):
    """Return (prev_period_df, curr_period_df, prev_label, curr_label) using the
    two most recent distinct periods in a time-series revenue table."""
    periods = sorted(r.df["_period"].dropna().unique())
    if len(periods) < 2:
        return None
    prev_p, curr_p = periods[-2], periods[-1]
    prev_df = r.df[r.df["_period"] == prev_p]
    curr_df = r.df[r.df["_period"] == curr_p]
    return prev_df, curr_df, prev_p, curr_p


def kpi_nrr(r: RevenueTable) -> KPIResult:
    if not r.has_data or "_mrr" not in r.df.columns:
        return _na("nrr", "Envie uma planilha de receita recorrente (MRR) por cliente.")
    if not r.is_timeseries or not r.has("customer_id") and not r.has("customer_name"):
        return _na(
            "nrr",
            "Para calcular NRR são necessários pelo menos dois períodos (ex: coluna de mês) "
            "de MRR por cliente, para comparar a base existente entre os períodos.",
        )
    frames = _period_cohort_frames(r)
    if frames is None:
        return _na("nrr", "Não há pelo menos dois períodos distintos de MRR para comparar.")
    prev_df, curr_df, prev_p, curr_p = frames
    prev_map = prev_df.groupby("_customer")["_mrr"].sum()
    curr_map = curr_df.groupby("_customer")["_mrr"].sum()
    cohort = prev_map[prev_map > 0].index
    if len(cohort) == 0:
        return _na("nrr", "Não há clientes com MRR positivo no período anterior para formar a base (cohort).")
    starting_mrr = prev_map.loc[cohort].sum()
    ending_mrr_same_cohort = curr_map.reindex(cohort).fillna(0).sum()
    nrr = ending_mrr_same_cohort / starting_mrr
    return _ok("nrr", nrr, fmt_pct(nrr),
                prev_period=str(prev_p)[:10], curr_period=str(curr_p)[:10],
                starting_mrr=starting_mrr, ending_mrr=ending_mrr_same_cohort)


def kpi_grr(r: RevenueTable) -> KPIResult:
    if not r.has_data or "_mrr" not in r.df.columns:
        return _na("grr", "Envie uma planilha de receita recorrente (MRR) por cliente.")
    if not r.is_timeseries:
        return _na(
            "grr",
            "Para calcular GRR são necessários pelo menos dois períodos de MRR por cliente, "
            "desconsiderando expansão (upsell).",
        )
    frames = _period_cohort_frames(r)
    if frames is None:
        return _na("grr", "Não há pelo menos dois períodos distintos de MRR para comparar.")
    prev_df, curr_df, prev_p, curr_p = frames
    prev_map = prev_df.groupby("_customer")["_mrr"].sum()
    curr_map = curr_df.groupby("_customer")["_mrr"].sum()
    cohort = prev_map[prev_map > 0].index
    if len(cohort) == 0:
        return _na("grr", "Não há clientes com MRR positivo no período anterior para formar a base (cohort).")
    starting_mrr = prev_map.loc[cohort].sum()
    ending_capped = curr_map.reindex(cohort).fillna(0).clip(upper=prev_map.loc[cohort])
    grr = ending_capped.sum() / starting_mrr
    return _ok("grr", grr, fmt_pct(grr),
                prev_period=str(prev_p)[:10], curr_period=str(curr_p)[:10])


def kpi_cac_payback(r: RevenueTable, cac_input: Optional[float], gross_margin_input: Optional[float]) -> KPIResult:
    if not r.has_data or "_mrr" not in r.df.columns:
        return _na("cac_payback", "Envie uma planilha de receita recorrente (MRR) por cliente.")
    cac = cac_input
    if cac is None:
        return _na("cac_payback", "Informe o CAC (custo de aquisição por cliente) no formulário de upload.")

    # Try to isolate newly acquired customers to compute their average revenue
    # (ARPA); fall back to the whole base if that isn't possible.
    r_df_for_arpa = None
    if r.has("new_customer"):
        new_customer_mask = coerce_bool(r.df[r.fields["new_customer"]]).fillna(False)
        r_df_for_arpa = r.df[new_customer_mask]
    elif r.is_timeseries:
        frames = _period_cohort_frames(r)
        if frames is not None:
            prev_df, curr_df, *_ = frames
            new_ids = set(curr_df["_customer"]) - set(prev_df.loc[prev_df["_mrr"] > 0, "_customer"])
            r_df_for_arpa = curr_df[curr_df["_customer"].isin(new_ids)]

    if r_df_for_arpa is None or r_df_for_arpa.empty:
        r_df_for_arpa = r.df  # fallback: use whole base as ARPA proxy

    arpa = r_df_for_arpa["_mrr"].mean()
    if not arpa:
        return _na("cac_payback", "Não foi possível estimar a receita média mensal por cliente novo (ARPA).")
    margin = gross_margin_input if gross_margin_input else 1.0
    months = cac / (arpa * margin)
    return _ok("cac_payback", months, fmt_months(months), cac=cac, arpa=arpa, gross_margin=margin)


def kpi_magic_number(r: RevenueTable, sm_spend_prev: Optional[float]) -> KPIResult:
    if not r.has_data or "_mrr" not in r.df.columns or not r.is_timeseries:
        return _na(
            "magic_number",
            "É necessária uma série de receita recorrente com pelo menos dois períodos (trimestres).",
        )
    periods = sorted(r.df["_period"].dropna().unique())
    if len(periods) < 2:
        return _na("magic_number", "Não há pelo menos dois períodos distintos de receita para comparar.")
    prev_p, curr_p = periods[-2], periods[-1]
    prev_rev = r.df.loc[r.df["_period"] == prev_p, "_mrr"].sum() * 3  # quarterly proxy
    curr_rev = r.df.loc[r.df["_period"] == curr_p, "_mrr"].sum() * 3
    spend = sm_spend_prev
    if spend is None:
        return _na(
            "magic_number",
            "Informe o investimento em vendas & marketing do período anterior no formulário "
            "de upload para calcular o magic number.",
        )
    if not spend:
        return _na("magic_number", "O investimento em vendas & marketing informado é zero.")
    magic = (curr_rev - prev_rev) / spend
    return _ok("magic_number", magic, fmt_ratio(magic), prev_revenue=prev_rev, curr_revenue=curr_rev)


# --------------------------------------------------------------------------
# Individual KPI calculators — Transversais
# --------------------------------------------------------------------------

def kpi_cac(r: RevenueTable, cac_input: Optional[float],
            marketing_spend_input: Optional[float], sales_spend_input: Optional[float]) -> KPIResult:
    if cac_input is not None:
        return _ok("cac", cac_input, fmt_money(cac_input), source="informado manualmente")

    spend = None
    if r.has_data and r.has("marketing_spend"):
        spend = coerce_numeric(r.df[r.fields["marketing_spend"]]).sum()
    if r.has_data and r.has("sales_spend"):
        spend = (spend or 0) + coerce_numeric(r.df[r.fields["sales_spend"]]).sum()
    if spend is None and (marketing_spend_input or sales_spend_input):
        spend = (marketing_spend_input or 0) + (sales_spend_input or 0)

    new_customers = None
    if r.has_data:
        if r.has("new_customer"):
            new_customers = coerce_bool(r.df[r.fields["new_customer"]]).fillna(False).sum()
        elif r.is_timeseries:
            frames = _period_cohort_frames(r)
            if frames is not None:
                prev_df, curr_df, *_ = frames
                new_ids = set(curr_df["_customer"]) - set(prev_df["_customer"])
                new_customers = len(new_ids)
        elif r.has("customer_id") or r.has("customer_name"):
            new_customers = r.df["_customer"].nunique()

    if spend is None:
        return _na(
            "cac",
            "Informe o CAC diretamente, ou o investimento em marketing/vendas do período "
            "no formulário de upload (colunas 'Marketing Spend'/'Sales Spend' também são aceitas).",
        )
    if not new_customers:
        return _na("cac", "Não foi possível identificar quantos clientes novos foram adquiridos no período.")
    cac = spend / new_customers
    return _ok("cac", cac, fmt_money(cac), spend=spend, new_customers=int(new_customers))


def kpi_churn(r: RevenueTable) -> KPIResult:
    if r.has_data and "_mrr" in r.df.columns:
        if r.is_timeseries:
            frames = _period_cohort_frames(r)
            if frames is not None:
                prev_df, curr_df, prev_p, curr_p = frames
                prev_map = prev_df.groupby("_customer")["_mrr"].sum()
                curr_map = curr_df.groupby("_customer")["_mrr"].sum()
                cohort = prev_map[prev_map > 0].index
                if len(cohort):
                    starting = prev_map.loc[cohort].sum()
                    lost = (prev_map.loc[cohort] - curr_map.reindex(cohort).fillna(0)).clip(lower=0).sum()
                    rate = lost / starting if starting else None
                    if rate is not None:
                        trend = []
                        periods = sorted(r.df["_period"].dropna().unique())
                        for i in range(1, len(periods)):
                            pm = r.df.loc[r.df["_period"] == periods[i - 1]].groupby("_customer")["_mrr"].sum()
                            cm = r.df.loc[r.df["_period"] == periods[i]].groupby("_customer")["_mrr"].sum()
                            coh = pm[pm > 0].index
                            if len(coh) == 0:
                                continue
                            st = pm.loc[coh].sum()
                            ls = (pm.loc[coh] - cm.reindex(coh).fillna(0)).clip(lower=0).sum()
                            trend.append({"period": str(periods[i])[:7], "value": ls / st if st else 0})
                        return _ok("churn", rate, fmt_pct(rate), chart={"type": "trend", "data": trend},
                                    kind="churn de receita (MRR)")
        elif "_churned" in r.df.columns:
            total = r.df["_customer"].nunique() if "_customer" in r.df.columns else len(r.df)
            churned = r.df.loc[r.df["_churned"], "_customer"].nunique() if "_customer" in r.df.columns else r.df["_churned"].sum()
            if total:
                rate = churned / total
                return _ok("churn", rate, fmt_pct(rate), kind="churn de clientes", churned=int(churned), total=int(total))

    if r.has_data and r.has("purchase_count"):
        counts = coerce_numeric(r.df[r.fields["purchase_count"]])
        repeat = (counts > 1).sum()
        total = counts.notna().sum()
        if total:
            rate = repeat / total
            return _ok("churn", rate, fmt_pct(rate), kind="taxa de recompra/retenção (modelo transacional)")

    return _na(
        "churn",
        "Envie uma planilha de clientes com indicador de cancelamento (coluna 'Churned'), "
        "MRR em pelo menos dois períodos, ou número de pedidos por cliente (para negócios "
        "transacionais, vira taxa de recompra).",
    )


def kpi_cltv(r: RevenueTable, gross_margin_input: Optional[float]) -> KPIResult:
    if not r.has_data or "_mrr" not in r.df.columns:
        return _na("cltv", "Envie uma planilha de receita recorrente (MRR) por cliente.")
    churn_result = kpi_churn(r)
    if not churn_result.available or not churn_result.value:
        return _na("cltv", "É necessário calcular a taxa de churn primeiro (ver KPI de Churn) para estimar o CLTV.")
    arpa = r.df["_mrr"][r.df["_mrr"] > 0].mean()
    if not arpa:
        return _na("cltv", "Não foi possível estimar a receita média por cliente (ARPA).")
    margin = gross_margin_input if gross_margin_input else 1.0
    monthly_churn = churn_result.value if "receita" in (churn_result.extra.get("kind") or "") else churn_result.value
    cltv = (arpa * margin) / monthly_churn
    return _ok("cltv", cltv, fmt_money(cltv), arpa=arpa, monthly_churn=monthly_churn, gross_margin=margin)


def kpi_ltv_cac(cltv_result: KPIResult, cac_result: KPIResult) -> KPIResult:
    if not cltv_result.available or not cac_result.available:
        missing = []
        if not cltv_result.available:
            missing.append("CLTV")
        if not cac_result.available:
            missing.append("CAC")
        return _na("ltv_cac", f"Depende do cálculo de {', '.join(missing)} (veja os KPIs correspondentes).")
    if not cac_result.value:
        return _na("ltv_cac", "O CAC calculado é zero.")
    ratio = cltv_result.value / cac_result.value
    return _ok("ltv_cac", ratio, fmt_ratio(ratio))


def kpi_health_score(r: RevenueTable) -> KPIResult:
    if not r.has_data:
        return _na("health_score", "Envie uma planilha de clientes para calcular um health score.")
    if r.has("health_score"):
        col = coerce_numeric(r.df[r.fields["health_score"]])
        avg = col.mean()
        return _ok("health_score", avg, f"{avg:.1f}", note="Calculado a partir da coluna de health score enviada.")

    signals = {}
    if r.has("last_activity_date"):
        last = coerce_datetime(r.df[r.fields["last_activity_date"]])
        recency_days = (pd.Timestamp.today().normalize() - last).dt.days
        recency_score = (1 - (recency_days.clip(lower=0) / max(recency_days.max(), 1))).clip(0, 1)
        signals["recencia"] = recency_score
    if "_mrr" in (r.df.columns if r.df is not None else []):
        mrr = r.df["_mrr"].fillna(0)
        if mrr.max() > 0:
            signals["monetario"] = (mrr / mrr.max()).clip(0, 1)
    if r.has("purchase_count"):
        freq = coerce_numeric(r.df[r.fields["purchase_count"]]).fillna(0)
        if freq.max() > 0:
            signals["frequencia"] = (freq / freq.max()).clip(0, 1)

    if not signals:
        return _na(
            "health_score",
            "Para estimar um health score são necessárias colunas como 'Health Score' pronta, "
            "ou sinais como última atividade, MRR e frequência de pedidos por cliente.",
        )
    composite = pd.concat(signals.values(), axis=1).mean(axis=1) * 100
    avg = composite.mean()
    note = ("Score composto (0-100) estimado a partir de sinais disponíveis (" +
            ", ".join(signals.keys()) + "); não é um health score oficial de CS.")
    return _ok("health_score", avg, f"{avg:.1f}", note=note)


def kpi_revenue_per_rep(d: DealsTable) -> KPIResult:
    if not d.has_data or not d.has("owner", "amount"):
        return _na("revenue_per_rep", "São necessárias colunas de responsável (rep) e valor do negócio.")
    won = d.df[d.df["_is_won"]]
    if won.empty:
        return _na("revenue_per_rep", "Não há negócios marcados como ganhos nos dados enviados.")
    total = won["_amount"].sum()
    n_reps = won["_owner"].nunique()
    if not n_reps:
        return _na("revenue_per_rep", "Não foi possível identificar vendedores distintos.")
    per_rep = total / n_reps
    table = won.groupby("_owner")["_amount"].sum().sort_values(ascending=False).reset_index()
    table.columns = ["owner", "revenue"]
    table["revenue"] = table["revenue"].apply(fmt_money)
    return _ok("revenue_per_rep", per_rep, fmt_money(per_rep), table=table.to_dict("records"), n_reps=n_reps)


# --------------------------------------------------------------------------
# Orchestrator
# --------------------------------------------------------------------------

def compute_all(deals_df: Optional[pd.DataFrame], revenue_df: Optional[pd.DataFrame],
                 inputs: Optional[Dict[str, float]] = None) -> Dict[str, KPIResult]:
    inputs = inputs or {}
    d = DealsTable(deals_df)
    r = RevenueTable(revenue_df)

    results: Dict[str, KPIResult] = {}
    results["win_rate"] = kpi_win_rate(d)
    results["stage_conversion"] = kpi_stage_conversion(d)
    results["pipeline_coverage"] = kpi_pipeline_coverage(d, inputs.get("remaining_quota"))
    results["sales_cycle"] = kpi_sales_cycle(d)
    results["forecast_accuracy"] = kpi_forecast_accuracy(d)
    results["quota_attainment"] = kpi_quota_attainment(d)
    results["avg_deal_size"] = kpi_avg_deal_size(d)

    results["arr_mrr"] = kpi_arr_mrr(r)
    results["nrr"] = kpi_nrr(r)
    results["grr"] = kpi_grr(r)
    results["cac_payback"] = kpi_cac_payback(r, inputs.get("cac"), inputs.get("gross_margin"))
    results["magic_number"] = kpi_magic_number(r, inputs.get("sm_spend_prev"))

    results["cac"] = kpi_cac(r, inputs.get("cac"), inputs.get("marketing_spend"), inputs.get("sales_spend"))
    results["churn"] = kpi_churn(r)
    results["cltv"] = kpi_cltv(r, inputs.get("gross_margin"))
    results["ltv_cac"] = kpi_ltv_cac(results["cltv"], results["cac"])
    results["health_score"] = kpi_health_score(r)
    results["revenue_per_rep"] = kpi_revenue_per_rep(d)

    return results


def detection_summary(deals_df: Optional[pd.DataFrame], revenue_df: Optional[pd.DataFrame]) -> Dict[str, Any]:
    d = DealsTable(deals_df)
    r = RevenueTable(revenue_df)
    return {
        "deals_fields": d.fields,
        "revenue_fields": r.fields,
        "deals_rows": 0 if not d.has_data else len(d.df),
        "revenue_rows": 0 if not r.has_data else len(r.df),
        "revenue_is_timeseries": r.is_timeseries,
    }
