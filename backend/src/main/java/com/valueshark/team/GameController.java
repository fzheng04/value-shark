package com.valueshark.team;

import java.time.LocalDate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class GameController {

    private final GameService service;

    public GameController(GameService service) {
        this.service = service;
    }

    @GetMapping("/api/games")
    public GamesDto games(@RequestParam(required = false) LocalDate date) {
        return service.gamesOn(date);
    }
}
