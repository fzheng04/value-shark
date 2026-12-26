package com.valueshark.live;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class LiveController {

    private final LiveService live;
    private final LiveRepository games;

    public LiveController(LiveService live, LiveRepository games) {
        this.live = live;
        this.games = games;
    }

    /** Today's scores, and the box score of one game when asked for, pushed as they are read. */
    @GetMapping(path = "/api/live", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestParam(required = false) Long game) {
        if (game == null) {
            return live.watch(null, null);
        }
        long sourceId = games.sourceId(game)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "no such game"));
        return live.watch(game, sourceId);
    }
}
