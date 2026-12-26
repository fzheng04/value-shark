"""Read public ESPN link metadata only. No redirects, scripts or article body storage."""

import json
import logging
import re
from html.parser import HTMLParser
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from time import monotonic, time
from urllib.parse import parse_qs, urlsplit

log = logging.getLogger(__name__)
STORY = re.compile(r"https://www\.espn\.com/nba/story/_/id/(\d+)(?:/[\w-]*)?")
PHOTO = re.compile(r"/photo/(?:[\w-]+/)+[\w-]+\.(?:jpe?g|png|webp)", re.I)
CACHE = Path.home() / ".cache" / "value-shark" / "previews.json"


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = {}

    def handle_starttag(self, tag, attrs):
        if tag != "meta":
            return
        attributes = dict(attrs)
        name = (attributes.get("property") or "").lower()
        value = (attributes.get("content") or "").strip()
        if name in {"og:title", "og:description", "og:image", "og:url"} and value:
            self.tags.setdefault(name, value)


def photo_url(value: str) -> str | None:
    # ESPN's share image often wraps a /photo/ path in its CDN resizer.
    parts = urlsplit(value)
    if parts.scheme != "https" or not re.fullmatch(r"a[0-9]?\.espncdn\.com", parts.netloc):
        return None
    path = parts.path
    if path == "/combiner/i":
        path = parse_qs(parts.query).get("img", [""])[0]
    if PHOTO.fullmatch(path):
        return "https://a.espncdn.com" + path
    return None


def read_preview(url: str) -> dict:
    match = STORY.fullmatch(url)
    if not match:
        return {}
    connection = HTTPSConnection("www.espn.com", timeout=4)
    try:
        connection.request("GET", urlsplit(url).path, headers={"Accept": "text/html"})
        with connection.getresponse() as response:
            if response.status != 200 or response.headers.get_content_type() != "text/html":
                return {}
            data = response.read(65536).decode("utf-8", errors="replace")
        head = Head()
        head.feed(re.split(r"</head\s*>|<body\b", data, maxsplit=1, flags=re.I)[0])
        tags = head.tags
        canonical = STORY.fullmatch(tags.get("og:url", url))
        if not canonical or canonical[1] != match[1]:
            return {}
        return {"headline": tags.get("og:title"), "summary": tags.get("og:description"),
                "image_url": photo_url(tags.get("og:image", "")), "url": canonical[0]}
    except (OSError, HTTPException, ValueError):
        log.warning("ESPN preview unavailable for story %s", match[1])
        return {}
    finally:
        connection.close()


def previews(urls: list[str]) -> dict[str, dict]:
    """Reuse tags between scheduled runs. Bound the delay before injury reporting."""
    now = time()
    deadline = monotonic() + 12
    try:
        cache = json.loads(CACHE.read_text())
    except (OSError, ValueError):
        cache = {}
    current = {}
    for url in dict.fromkeys(urls):
        if not STORY.fullmatch(url):
            continue
        entry = cache.get(url)
        if entry and entry["expires"] > now:
            current[url] = entry
        elif monotonic() < deadline:
            tags = read_preview(url)
            current[url] = {"expires": now + (21600 if tags else 3600), "tags": tags}
    try:
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_text(json.dumps(current))
    except OSError:
        log.warning("could not cache ESPN previews")
    return {url: entry["tags"] for url, entry in current.items()}
