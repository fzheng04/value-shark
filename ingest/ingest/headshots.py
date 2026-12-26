"""Download player headshots from ESPN, once each, for the backend to serve."""

import logging
import os
import urllib.request
from pathlib import Path

log = logging.getLogger(__name__)

# Gitignored: these are ESPN's images, for private use.
FOLDER = Path(__file__).resolve().parents[1] / "headshots"
# ESPN's resizer. The full-size picture is about 25 times as large.
URL = "https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/{}.png&w=96&h=70"
PNG = b"\x89PNG\r\n\x1a\n"


def _download(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=15) as response:
        return response.read()


def save_headshots(athlete_ids: list[int], folder: Path = FOLDER) -> tuple[int, int]:
    """Fetch the pictures not already saved. Returns how many were saved and how many failed."""
    folder.mkdir(exist_ok=True)
    saved = failed = 0
    for athlete_id in athlete_ids:
        path = folder / f"{athlete_id}.png"
        if path.exists():
            continue
        try:
            image = _download(URL.format(athlete_id))
            if not image.startswith(PNG):
                raise ValueError("not a PNG")
        except (OSError, ValueError) as error:
            log.warning("no headshot for athlete %s: %s", athlete_id, error)
            failed += 1
            continue
        # Write then rename, so a half-written file is never served.
        part = path.with_suffix(".part")
        part.write_bytes(image)
        os.replace(part, path)
        saved += 1
    return saved, failed
