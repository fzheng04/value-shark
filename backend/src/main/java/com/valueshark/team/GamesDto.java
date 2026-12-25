package com.valueshark.team;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** One US Eastern date's games. A null readAt means that date's schedule was never read. */
public record GamesDto(LocalDate date, Instant readAt, boolean stale, List<Game> games) {

    public record Game(long id, Instant startTime, boolean timeConfirmed, String status, Side away, Side home) {
    }

    /** record is the won-lost record, null when the source gave none. */
    public record Side(String abbreviation, String name, String record) {
    }
}
