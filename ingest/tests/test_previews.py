from unittest.mock import MagicMock

import pytest

from ingest import news, previews

URL = "https://www.espn.com/nba/story/_/id/50879867/sources-trent-sign-blazers-release-bucks"
PHOTO = "https://a.espncdn.com/photo/2026/1218/r1761651_1296x729_16-9.jpg"


@pytest.fixture
def page(monkeypatch, tmp_path):
    monkeypatch.setattr(previews, "CACHE", tmp_path / "cache.json")
    client = MagicMock()
    monkeypatch.setattr(previews, "HTTPSConnection", client)
    response = client.return_value.getresponse.return_value.__enter__.return_value
    response.status = 200
    response.headers.get_content_type.return_value = "text/html"
    response.read.return_value = b"""
        <meta property="og:url" content="https://www.espn.com/nba/story/_/id/50879867/sources-trent-sign-blazers-release-bucks"/>
        <meta content="Sources: Trent to sign with Blazers after release from Bucks" property="og:title">
        <meta property="og:image" content="https://a4.espncdn.com/combiner/i?img=%2Fphoto%2F2026%2F1218%2Fr1761651_1296x729_16%2D9.jpg">
        </head><body><meta property="og:description" content="ignored">
    """
    return client, response


# Cached Open Graph fields override only the feed values they supply.
def test_preview_keeps_missing_feed_fields_and_reuses_metadata(page, monkeypatch):
    client, _ = page
    payload = {"articles": [{"id": 50879867, "headline": "Feed headline", "description": "Feed summary",
                             "published": "2026-12-25T14:00:00Z", "type": "Preview",
                             "links": {"web": {"href": URL}}}]}
    monkeypatch.setattr(news, "espn_nba_news", lambda **kwargs: payload)
    item, = news.fetch_news()
    assert item.headline == "Sources: Trent to sign with Blazers after release from Bucks"
    assert item.image_url == PHOTO
    assert item.summary == "Feed summary"
    assert item.url == URL
    assert news.fetch_news() == [item]
    client.assert_called_once()


# Off-site URLs and redirects cannot trigger additional requests.
def test_no_external_requests_or_redirects(page):
    client, response = page
    assert not previews.read_preview(URL.replace("www.espn.com", "www.espn.com.example.org"))
    client.assert_not_called()
    response.status = 302
    assert not previews.read_preview(URL)
    client.return_value.request.assert_called_once()


# A different story ID or external image cannot replace trusted metadata.
def test_mismatched_story_and_external_photo_are_rejected(page):
    assert not previews.read_preview(URL.replace("50879867", "1"))
    assert previews.photo_url("https://a.espncdn.com/combiner/i?img=https://example.org/photo/a.jpg") is None


# A timeout closes the connection and leaves the feed available.
def test_timeout_leaves_feed_usable(page):
    client, _ = page
    client.return_value.request.side_effect = TimeoutError()
    assert previews.previews([URL]) == {URL: {}}
    client.return_value.close.assert_called_once()
