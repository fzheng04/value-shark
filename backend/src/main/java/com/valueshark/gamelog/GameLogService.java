package com.valueshark.gamelog;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GameLogService {
    private final GameLogRepository logs;
    private final Clock clock;

    public GameLogService(GameLogRepository logs, Clock clock) {
        this.logs = logs;
        this.clock = clock;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public GameLogDto recent(Long playerId, String team, int count, Venue venue, String opponent) {
        Instant read = logs.readAt();
        boolean stale = read != null && read.isBefore(clock.instant().minus(Duration.ofHours(12)));
        return new GameLogDto(read, stale, logs.recent(playerId, team, count, venue, opponent));
    }
}
