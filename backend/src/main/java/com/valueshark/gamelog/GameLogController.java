package com.valueshark.gamelog;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class GameLogController {
    private final GameLogService logs;

    public GameLogController(GameLogService logs) {
        this.logs = logs;
    }

    @GetMapping("/api/log")
    public GameLogDto recent(@RequestParam(required = false) Long playerId,
            @RequestParam(required = false) String team, @RequestParam(defaultValue = "5") int count) {
        if ((playerId == null) == (team == null) || count <= 0
                || (playerId != null && playerId <= 0) || (team != null && !team.matches("[A-Z]{2,4}"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return logs.recent(playerId, team, count);
    }
}
