package com.valueshark.news;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NewsService {

    /** Ingest rests overnight for about 10 hours, so anything older has missed reads. */
    static final Duration STALE_AFTER = Duration.ofHours(12);

    static final int LIMIT = 100;

    private final NewsRepository news;
    private final Clock clock;

    public NewsService(NewsRepository news, Clock clock) {
        this.news = news;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public NewsDto latest() {
        Instant readAt = news.readAt().orElse(null);
        boolean stale = readAt != null && Duration.between(readAt, clock.instant()).compareTo(STALE_AFTER) > 0;
        return new NewsDto(readAt, stale, news.newest(LIMIT));
    }
}
