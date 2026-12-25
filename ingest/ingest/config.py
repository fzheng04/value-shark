"""Database settings from the environment, falling back to the repo's .env."""

import os
from pathlib import Path

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


def _env_file(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    pairs = (
        line.split("=", 1)
        for line in path.read_text().splitlines()
        if "=" in line and not line.lstrip().startswith("#")
    )
    return {key.strip(): value.strip() for key, value in pairs}


def connection_settings(env_file: Path = ENV_FILE) -> dict[str, str]:
    values = {**_env_file(env_file), **os.environ}
    missing = [k for k in ("POSTGRES_DB", "POSTGRES_USER", "POSTGRES_PASSWORD") if not values.get(k)]
    if missing:
        raise SystemExit(f"set {', '.join(missing)} in .env")
    return {
        "host": values.get("POSTGRES_HOST") or "localhost",
        "port": values.get("POSTGRES_PORT") or "5432",
        "dbname": values["POSTGRES_DB"],
        "user": values["POSTGRES_USER"],
        "password": values["POSTGRES_PASSWORD"],
    }
