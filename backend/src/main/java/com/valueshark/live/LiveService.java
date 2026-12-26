package com.valueshark.live;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Reads the source only while someone is watching, and only the games they are watching. However many
 * pages are open, each game is read once. Nothing is stored: the latest copy lives in memory.
 */
@Service
public class LiveService {

    private static final Logger log = LoggerFactory.getLogger(LiveService.class);
    private static final ZoneId EASTERN = ZoneId.of("America/New_York");

    /** A little under the 5 second tick, so a game in progress is read on every one. */
    private static final Duration DURING_GAME = Duration.ofSeconds(4);
    private static final Duration BEFORE_GAME = Duration.ofSeconds(30);
    private static final Duration AFTER_GAME = Duration.ofMinutes(10);
    /** About two missed reads of a game in progress. */
    private static final Duration GRACE = Duration.ofSeconds(10);

    /** A null gameId watches the scores only. */
    private record Watcher(SseEmitter emitter, Long gameId, Long sourceGameId) {
    }

    /** value and readAt are from the last good read, and are null if there has been none. */
    private record Copy<T>(T value, Instant readAt, Instant triedAt) {
    }

    private final LiveGameProvider provider;
    private final LiveRepository games;
    private final Clock clock;
    private final List<Watcher> watchers = new CopyOnWriteArrayList<>();

    // Touched only inside tick(), which is synchronized.
    private final Map<Long, Copy<LiveDto.BoxScore>> boxes = new HashMap<>();
    private Copy<List<LiveGameProvider.SourceScore>> scores;
    private LocalDate scoresDate;

    public LiveService(LiveGameProvider provider, LiveRepository games, Clock clock) {
        this.provider = provider;
        this.games = games;
        this.clock = clock;
    }

    public SseEmitter watch(Long gameId, Long sourceGameId) {
        var emitter = new SseEmitter(Duration.ofMinutes(30).toMillis());
        var watcher = new Watcher(emitter, gameId, sourceGameId);
        emitter.onCompletion(() -> watchers.remove(watcher));
        emitter.onTimeout(() -> watchers.remove(watcher));
        emitter.onError(e -> watchers.remove(watcher));
        watchers.add(watcher);
        // Send what we have now instead of waiting for the next tick.
        Thread.startVirtualThread(this::tick);
        return emitter;
    }

    /** Apart from watch() so tests can add their own emitter and run each tick themselves. */
    void add(SseEmitter emitter, Long gameId, Long sourceGameId) {
        watchers.add(new Watcher(emitter, gameId, sourceGameId));
    }

    @Scheduled(fixedRate = 5000)
    synchronized void tick() {
        if (watchers.isEmpty()) {
            return;
        }
        LocalDate today = LocalDate.ofInstant(clock.instant(), EASTERN);
        if (!today.equals(scoresDate)) {
            scores = null;
            scoresDate = today;
        }
        refresh(today);

        LiveDto.Scores scoresDto = scoresDto(games.idsBySourceId(today));
        for (Watcher watcher : watchers) {
            try {
                send(watcher.emitter(), "scores", scoresDto);
                if (watcher.gameId() != null) {
                    send(watcher.emitter(), "box", boxDto(watcher.gameId(), boxes.get(watcher.sourceGameId())));
                }
            } catch (IOException | IllegalStateException e) {
                watchers.remove(watcher);
            }
        }
    }

    /** Reads whatever is due, all at once, so one slow game does not hold up the others. */
    private void refresh(LocalDate today) {
        var watched = new HashSet<Long>();
        watchers.forEach(w -> {
            if (w.sourceGameId() != null) {
                watched.add(w.sourceGameId());
            }
        });
        boolean anyOn = scores != null && scores.value() != null
                && scores.value().stream().anyMatch(s -> s.state().equals("in"));
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var scoreRead = isDue(scores, anyOn ? DURING_GAME : BEFORE_GAME)
                    ? pool.submit(() -> read("scores", scores, () -> provider.scores(today)))
                    : null;
            var boxReads = new HashMap<Long, java.util.concurrent.Future<Copy<LiveDto.BoxScore>>>();
            for (Long id : watched) {
                Copy<LiveDto.BoxScore> last = boxes.get(id);
                if (isDue(last, interval(last))) {
                    boxReads.put(id, pool.submit(() -> read("game " + id, last, () -> provider.boxScore(id))));
                }
            }
            if (scoreRead != null) {
                scores = scoreRead.get();
            }
            for (var entry : boxReads.entrySet()) {
                boxes.put(entry.getKey(), entry.getValue().get());
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (java.util.concurrent.ExecutionException e) {
            throw new IllegalStateException(e);
        }
    }

    private boolean isDue(Copy<?> copy, Duration interval) {
        return copy == null || Duration.between(copy.triedAt(), clock.instant()).compareTo(interval) >= 0;
    }

    private static Duration interval(Copy<LiveDto.BoxScore> copy) {
        if (copy == null || copy.value() == null) {
            return DURING_GAME;
        }
        return switch (copy.value().state()) {
            case "in" -> DURING_GAME;
            case "post" -> AFTER_GAME;
            default -> BEFORE_GAME;
        };
    }

    /** A failed read keeps the last good copy, which then turns stale. */
    private <T> Copy<T> read(String what, Copy<T> last, Supplier<T> source) {
        try {
            T value = source.get();
            Instant now = clock.instant();
            return new Copy<>(value, now, now);
        } catch (RuntimeException e) {
            log.warn("could not read {}: {}", what, e.toString());
            return new Copy<>(last == null ? null : last.value(), last == null ? null : last.readAt(),
                    clock.instant());
        }
    }

    private boolean isStale(Instant readAt, Duration interval) {
        return readAt != null && Duration.between(readAt, clock.instant()).compareTo(interval.plus(GRACE)) > 0;
    }

    private LiveDto.Scores scoresDto(Map<Long, Long> ids) {
        if (scores == null || scores.value() == null) {
            return new LiveDto.Scores(provider.sport(), null, false, List.of());
        }
        List<LiveDto.Score> list = scores.value().stream()
                .filter(s -> ids.containsKey(s.sourceGameId()))
                .map(s -> new LiveDto.Score(ids.get(s.sourceGameId()), s.state(), s.detail(), s.awayScore(),
                        s.homeScore()))
                .toList();
        boolean anyOn = list.stream().anyMatch(s -> s.state().equals("in"));
        return new LiveDto.Scores(provider.sport(), scores.readAt(),
                isStale(scores.readAt(), anyOn ? DURING_GAME : BEFORE_GAME), list);
    }

    private LiveDto.Box boxDto(long gameId, Copy<LiveDto.BoxScore> copy) {
        if (copy == null || copy.value() == null) {
            return new LiveDto.Box(gameId, provider.sport(), null, false, null);
        }
        return new LiveDto.Box(gameId, provider.sport(), copy.readAt(), isStale(copy.readAt(), interval(copy)),
                copy.value());
    }

    private static void send(SseEmitter emitter, String name, Object data) throws IOException {
        emitter.send(SseEmitter.event().name(name).data(data, MediaType.APPLICATION_JSON));
    }
}
