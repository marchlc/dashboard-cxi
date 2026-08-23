"""RevOps KPI Dashboard — Dash application entry point.

Run locally with ``python run_revops_dashboard.py`` (repo root) or serve
``revops_app.app:server`` with gunicorn in production.
"""

from __future__ import annotations

import dash

from .callbacks import register_callbacks
from .layout import serve_layout

# No external stylesheet: revops_app/assets/style.css implements the small
# subset of Bootstrap-like classes dash-bootstrap-components emits, so the
# app renders correctly even without internet access to a CSS CDN.
app = dash.Dash(
    __name__,
    suppress_callback_exceptions=True,
    title="RevOps KPI Dashboard",
)
server = app.server
app.layout = serve_layout
register_callbacks(app)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=8060)
