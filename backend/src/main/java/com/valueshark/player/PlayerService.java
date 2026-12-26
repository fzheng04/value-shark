package com.valueshark.player;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlayerService {

    /** Ingest rests overnight for about 10 hours, so anything older has missed reads. */
    static final Duration STALE_AFTER = Duration.ofHours(12);

    private final PlayerRepository players;
    private final Clock clock;

    public PlayerService(PlayerRepository players, Clock clock) {
        this.players = players;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PlayersDto all() {
        Instant readAt = players.averagesReadAt().orElse(null);
        boolean stale = readAt != null && Duration.between(readAt, clock.instant()).compareTo(STALE_AFTER) > 0;
        return new PlayersDto(readAt, stale, players.rostered());
    }
}
