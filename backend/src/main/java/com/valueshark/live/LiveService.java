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
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Reads the source only while someone is watching: the games on screen, and every game that has started,
 * which the leaderboard needs. However many pages are open, each game is read once. Nothing is stored:
 * the latest copy lives in memory.
 */
@Service
public class LiveService {

    private static final Logger log = LoggerFactory.getLogger(LiveService.class);
    private static final ZoneId EASTERN = ZoneId.of("America/New_York");

    /** A little under the 5 second tick, so a game in progress is read on every one. */
    private static final Duration DURING_GAME = Duration.ofSeconds(4);
    /** A game in progress that nobody has open: the leaderboard can lag a little. */
    private static final Duration IN_BACKGROUND = Duration.ofSeconds(14);
    private static final Duration BEFORE_GAME = Duration.ofSeconds(30);
    private static final Duration AFTER_GAME = Duration.ofMinutes(10);
    /** About two missed reads of a game in progress. */
    private static final Duration GRACE = Duration.ofSeconds(10);
    /** The averages are loaded by the ingest job, like the schedule. */
    private static final Duration AVERAGES_STALE_AFTER = Duration.ofHours(12);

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
        Map<Long, Long> ids = games.idsBySourceId(today);
        Set<Long> watched = watched();
        refresh(today, ids, watched);

        LiveDto.Scores scoresDto = scoresDto(ids);
        LiveDto.Leaders leaders = leadersDto(today, ids, watched);
        for (Watcher watcher : watchers) {
            try {
                send(watcher.emitter(), "scores", scoresDto);
                send(watcher.emitter(), "leaders", leaders);
                if (watcher.gameId() != null) {
                    send(watcher.emitter(), "box", boxDto(watcher.gameId(), boxes.get(watcher.sourceGameId())));
                }
            } catch (IOException | IllegalStateException e) {
                watchers.remove(watcher);
            }
        }
    }

    private Set<Long> watched() {
        var watched = new HashSet<Long>();
        watchers.forEach(w -> {
            if (w.sourceGameId() != null) {
                watched.add(w.sourceGameId());
            }
        });
        return watched;
    }

    /** The source's ids of today's games that are in progress or over. */
    private Set<Long> started(Map<Long, Long> ids) {
        if (scores == null || scores.value() == null) {
            return Set.of();
        }
        return scores.value().stream()
                .filter(s -> !s.state().equals("pre") && ids.containsKey(s.sourceGameId()))
                .map(LiveGameProvider.SourceScore::sourceGameId)
                .collect(Collectors.toSet());
    }

    /**
     * Reads whatever is due. The scores come first, as they say which games have started. The box scores
     * are then read all at once, so one slow game does not hold up the others.
     */
    private void refresh(LocalDate today, Map<Long, Long> ids, Set<Long> watched) {
        boolean anyOn = scores != null && scores.value() != null
                && scores.value().stream().anyMatch(s -> s.state().equals("in"));
        if (isDue(scores, anyOn ? DURING_GAME : BEFORE_GAME)) {
            scores = read("scores", scores, () -> provider.scores(today));
        }
        Set<Long> started = started(ids);
        var wanted = new HashSet<>(watched);
        wanted.addAll(started);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var boxReads = new HashMap<Long, Future<Copy<LiveDto.BoxScore>>>();
            for (Long id : wanted) {
                Copy<LiveDto.BoxScore> last = boxes.get(id);
                // A copy from before tip-off is out of date the moment the game starts.
                boolean behind = started.contains(id) && last != null && last.value() != null
                        && last.value().state().equals("pre");
                if (isDue(last, behind ? DURING_GAME : interval(last, watched.contains(id)))) {
                    boxReads.put(id, pool.submit(() -> read("game " + id, last, () -> provider.boxScore(id))));
                }
            }
            for (var entry : boxReads.entrySet()) {
                boxes.put(entry.getKey(), entry.getValue().get());
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (ExecutionException e) {
            throw new IllegalStateException(e);
        }
    }

    private boolean isDue(Copy<?> copy, Duration interval) {
        return copy == null || Duration.between(copy.triedAt(), clock.instant()).compareTo(interval) >= 0;
    }

    private static Duration interval(Copy<LiveDto.BoxScore> copy, boolean watched) {
        if (copy == null || copy.value() == null) {
            return DURING_GAME;
        }
        return switch (copy.value().state()) {
            case "in" -> watched ? DURING_GAME : IN_BACKGROUND;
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
        return new LiveDto.Box(gameId, provider.sport(), copy.readAt(), isStale(copy.readAt(), interval(copy, true)),
                copy.value());
    }

    private LiveDto.Leaders leadersDto(LocalDate today, Map<Long, Long> ids, Set<Long> watched) {
        Instant averagesReadAt = games.averagesReadAt().orElse(null);
        if (scores == null || scores.value() == null) {
            return new LiveDto.Leaders(provider.sport(), null, false, averagesReadAt != null, List.of(), List.of());
        }
        Set<Long> started = started(ids);
        var now = new HashMap<Long, Leaderboard.GameNow>();
        boolean stale = scoresDto(ids).stale() || averagesReadAt != null
                && Duration.between(averagesReadAt, clock.instant()).compareTo(AVERAGES_STALE_AFTER) > 0;
        for (var score : scores.value()) {
            Long gameId = ids.get(score.sourceGameId());
            if (gameId == null) {
                continue;
            }
            Copy<LiveDto.BoxScore> box = boxes.get(score.sourceGameId());
            boolean on = started.contains(score.sourceGameId());
            now.put(gameId, new Leaderboard.GameNow(on, box == null ? null : box.value()));
            if (on && box != null && box.value() != null) {
                stale |= isStale(box.readAt(), interval(box, watched.contains(score.sourceGameId())));
            }
        }
        // Seasons are named by their end year, and a new one starts in October.
        int season = today.getMonthValue() >= 10 ? today.getYear() + 1 : today.getYear();
        var ranking = Leaderboard.rank(games.candidates(today), now, season);
        return new LiveDto.Leaders(provider.sport(), scores.readAt(), stale, averagesReadAt != null,
                ranking.players(), ranking.missingGames());
    }

    private static void send(SseEmitter emitter, String name, Object data) throws IOException {
        emitter.send(SseEmitter.event().name(name).data(data, MediaType.APPLICATION_JSON));
    }
}
