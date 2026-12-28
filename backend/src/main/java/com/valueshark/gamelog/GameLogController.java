package com.valueshark.gamelog;

import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class GameLogController {
    private static final Set<String> TEAM_CODES = Set.of(
            "ATL", "BKN", "BOS", "CHA", "CHI", "CLE", "DAL", "DEN", "DET", "GS",
            "HOU", "IND", "LAC", "LAL", "MEM", "MIA", "MIL", "MIN", "NO", "NY",
            "OKC", "ORL", "PHI", "PHX", "POR", "SA", "SAC", "TOR", "UTAH", "WSH");

    private final GameLogService logs;

    public GameLogController(GameLogService logs) {
        this.logs = logs;
    }

    @GetMapping("/api/log")
    public GameLogDto recent(@RequestParam(required = false) Long playerId,
            @RequestParam(required = false) String team, @RequestParam(defaultValue = "5") int count,
            @RequestParam(required = false) Venue venue,
            @RequestParam(required = false) String opponent) {
        if ((playerId == null) == (team == null) || count <= 0
                || (opponent != null && !TEAM_CODES.contains(opponent))
                || (playerId != null && playerId <= 0) || (team != null && !team.matches("[A-Z]{2,4}"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return logs.recent(playerId, team, count, venue, opponent);
    }
}
