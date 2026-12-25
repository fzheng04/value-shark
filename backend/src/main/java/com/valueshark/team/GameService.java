package com.valueshark.team;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GameService {

    static final ZoneId EASTERN = ZoneId.of("America/New_York");

    /** The schedule is loaded by hand for now, so an older read is shown as stale. */
    static final Duration STALE_AFTER = Duration.ofHours(12);

    private final GameRepository games;
    private final Clock clock;

    public GameService(GameRepository games, Clock clock) {
        this.games = games;
        this.clock = clock;
    }

    /** A null date means today in US Eastern time. */
    @Transactional(readOnly = true)
    public GamesDto gamesOn(LocalDate requested) {
        LocalDate date = requested != null ? requested : LocalDate.ofInstant(clock.instant(), EASTERN);
        Instant readAt = games.readAt(date).orElse(null);
        boolean stale = readAt != null && Duration.between(readAt, clock.instant()).compareTo(STALE_AFTER) > 0;
        return new GamesDto(date, readAt, stale, games.findByDate(date));
    }
}
