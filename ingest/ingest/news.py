"""Read ESPN's NBA news feed and store the items that bear on a game."""

import re
from dataclasses import dataclass, replace
from datetime import datetime, timedelta, timezone

from sportsdataverse.nba import espn_nba_news

from .previews import previews

# Video and recaps are left out: the box score covers a finished game.
FILTERED_KINDS = {"HeadlineNews", "Story"}
KEPT_FOR = timedelta(days=7)

# Availability, lineups, minutes and roster moves. A word list, so it will miss some items.
GAME_INFO = re.compile(
    r"\b("
    r"injur\w*|surgery|sprain\w*|strain\w*|contusion|bruised?|fractur\w*|torn|soreness|concussion|illness|sidelined"
    r"|(ruled|listed|sit|sits|sitting|will be|is|remains?) out"
    r"|out (for|with|indefinitely)"
    r"|miss(es|ed|ing)? ((at least|the next|a|an|one|two|three|several|\d+) )*(games?|weeks?|months?|season)"
    r"|questionable|doubtful|game-time decision"
    r"|starting (lineup|five)|will start|off the bench|minutes (limit|restriction)|load management|resting"
    r"|suspend(ed|s)?|suspension"
    r"|trade[ds]?|waive[ds]?|released|buyout|sign(s|ed|ing)? with"
    r"|return(s|ing)? (to (play|action|practice|the lineup)|from)|targeting .{0,30}return"
    r")\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class Item:
    espn_id: int
    kind: str
    headline: str
    summary: str | None
    url: str
    published_at: datetime
    team_espn_ids: list[int]
    athlete_espn_ids: list[int]
    image_url: str | None = None


def header_image(article: dict) -> str | None:
    for image in article.get("images") or []:
        if not isinstance(image, dict) or image.get("type") != "header":
            continue
        url = image.get("url")
        if isinstance(url, str) and url.startswith("https://a.espncdn.com/photo/"):
            return url
    return None


def is_game_info(kind: str, headline: str, summary: str | None) -> bool:
    if kind == "Preview":
        return True
    return kind in FILTERED_KINDS and bool(GAME_INFO.search(f"{headline}\n{summary or ''}"))


def parse_news(payload: dict) -> list[Item]:
    items = []
    for article in payload["articles"]:
        url = article.get("links", {}).get("web", {}).get("href", "")
        headline = article.get("headline")
        summary = article.get("description") or None
        # Premium articles cannot be read without paying.
        if article.get("premium") or not headline or not url.startswith("https://"):
            continue
        if not is_game_info(article.get("type"), headline, summary):
            continue
        tags = article.get("categories", [])
        items.append(Item(
            espn_id=int(article["id"]),
            kind=article["type"],
            headline=headline,
            image_url=header_image(article),
            summary=summary,
            url=url,
            published_at=datetime.fromisoformat(article["published"].replace("Z", "+00:00")),
            team_espn_ids=sorted({int(t["teamId"]) for t in tags if t.get("teamId")}),
            athlete_espn_ids=sorted({int(t["athleteId"]) for t in tags if t.get("athleteId")}),
        ))
    return items


def fetch_news() -> list[Item]:
    payload = espn_nba_news(limit=50, return_parsed=False)
    # An empty feed is a failed read, not a day without news.
    if not payload.get("articles"):
        raise ValueError("no news articles")
    items = parse_news(payload)
    metadata = previews([item.url for item in items])
    result = []
    for item in items:
        tags = metadata.get(item.url, {})
        result.append(replace(item, headline=tags.get("headline") or item.headline,
                              summary=tags.get("summary") or item.summary,
                              url=tags.get("url") or item.url,
                              image_url=tags.get("image_url") or item.image_url))
    return result


def save_news(connection, items: list[Item], read_at: datetime | None = None) -> None:
    """Add or update `items` and drop old ones. The feed only reaches back a day or so."""
    read_at = read_at or datetime.now(timezone.utc)
    with connection.transaction(), connection.cursor() as cursor:
        for i in items:
            cursor.execute(
                """
                insert into news (espn_id, kind, headline, summary, url, published_at,
                                  team_espn_ids, athlete_espn_ids, image_url)
                values (%s, %s, %s, %s, %s, %s, %s::bigint[], %s::bigint[], %s)
                on conflict (espn_id) do update set
                    kind = excluded.kind, headline = excluded.headline, summary = excluded.summary,
                    url = excluded.url, image_url = excluded.image_url, published_at = excluded.published_at,
                    team_espn_ids = excluded.team_espn_ids, athlete_espn_ids = excluded.athlete_espn_ids
                """,
                (i.espn_id, i.kind, i.headline, i.summary, i.url, i.published_at,
                 i.team_espn_ids, i.athlete_espn_ids, i.image_url),
            )
        cursor.execute("delete from news where published_at < %s", (read_at - KEPT_FOR,))
        cursor.execute(
            """
            insert into news_read (read_at) values (%s)
            on conflict (only_row) do update set read_at = excluded.read_at
            """,
            (read_at,),
        )
