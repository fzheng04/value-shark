package com.valueshark.news;

import java.time.Instant;
import java.util.List;

/**
 * Game news, newest first.
 *
 * @param readAt when ESPN's feed was last read, or null if never
 */
public record NewsDto(Instant readAt, boolean stale, List<Item> items) {

    /**
     * @param teams abbreviations of the teams ESPN tagged
     * @param playerIds our IDs of the rostered players ESPN tagged
     */
    public record Item(long id, String headline, String summary, String url, String imageUrl, Instant publishedAt,
            List<String> teams, List<Long> playerIds) {
    }
}
