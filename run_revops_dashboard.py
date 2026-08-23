"""Convenience entry point: ``python run_revops_dashboard.py``."""

from revops_app.app import app

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=8060)
