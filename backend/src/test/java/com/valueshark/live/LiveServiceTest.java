package com.valueshark.live;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

class LiveServiceTest {

    private static final Instant START = Instant.parse("2026-12-26T01:00:00Z");

    private static final class TestClock extends Clock {
        private Instant now = START;

        void advance(int seconds) {
            now = now.plusSeconds(seconds);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    /** One game in progress, counting how often it is read. */
    private static final class FakeProvider implements LiveGameProvider {
        private int scoreReads;
        private int boxReads;
        private boolean failing;

        @Override
        public String sport() {
            return "nba";
        }

        @Override
        public List<SourceScore> scores(LocalDate date) {
            scoreReads++;
            failIfAsked();
            return List.of(new SourceScore(100, "in", "5:00 - 2nd", 40, 38));
        }

        @Override
        public LiveDto.BoxScore boxScore(long sourceGameId) {
            boxReads++;
            failIfAsked();
            return new LiveDto.BoxScore("in", "5:00 - 2nd", List.of());
        }

        private void failIfAsked() {
            if (failing) {
                throw new IllegalStateException("source down");
            }
        }
    }

    private static final class RecordingEmitter extends SseEmitter {
        private final List<Object> sent = new ArrayList<>();

        @Override
        public void send(SseEventBuilder event) {
            event.build().forEach(part -> sent.add(part.getData()));
        }

        LiveDto.Box lastBox() {
            return sent.stream().filter(LiveDto.Box.class::isInstance).map(LiveDto.Box.class::cast)
                    .toList().getLast();
        }

        LiveDto.Scores lastScores() {
            return sent.stream().filter(LiveDto.Scores.class::isInstance).map(LiveDto.Scores.class::cast)
                    .toList().getLast();
        }
    }

    private final TestClock clock = new TestClock();
    private final FakeProvider provider = new FakeProvider();
    private final LiveRepository repository = mock(LiveRepository.class);
    private final LiveService service = new LiveService(provider, repository, clock);

    private RecordingEmitter watcher() {
        when(repository.idsBySourceId(LocalDate.of(2026, 12, 25))).thenReturn(Map.of(100L, 1L));
        var emitter = new RecordingEmitter();
        service.add(emitter, 1L, 100L);
        return emitter;
    }

    // No viewers means no requests to the live provider.
    @Test
    void readsNothingWithNobodyWatching() {
        service.tick();

        assertThat(provider.scoreReads).isZero();
        assertThat(provider.boxReads).isZero();
    }

    // Two viewers of the same game share a single read.
    @Test
    void readsAGameOnceForTwoWatchers() {
        var first = watcher();
        var second = watcher();
        service.tick();

        assertThat(provider.scoreReads).isOne();
        assertThat(provider.boxReads).isOne();
        assertThat(first.lastBox()).isEqualTo(second.lastBox());
        assertThat(first.lastScores().games()).extracting(LiveDto.Score::gameId).containsExactly(1L);
    }

    // Repeated polls wait for the refresh interval before fetching again.
    @Test
    void readsAgainOnlyWhenDue() {
        watcher();
        service.tick();
        clock.advance(1);
        service.tick();
        assertThat(provider.boxReads).isOne();

        clock.advance(4);
        service.tick();
        assertThat(provider.boxReads).isEqualTo(2);
    }

    // A failed refresh preserves the last good data and marks it stale as it ages.
    @Test
    void aFailedReadKeepsTheLastCopyWhichTurnsStale() {
        var emitter = watcher();
        service.tick();
        provider.failing = true;

        clock.advance(5);
        service.tick();
        assertThat(emitter.lastBox().readAt()).isEqualTo(START);
        assertThat(emitter.lastBox().stale()).isFalse();

        clock.advance(10);
        service.tick();
        assertThat(emitter.lastBox().box()).isNotNull();
        assertThat(emitter.lastBox().readAt()).isEqualTo(START);
        assertThat(emitter.lastBox().stale()).isTrue();
        assertThat(emitter.lastScores().stale()).isTrue();
    }

    // A failed first read cannot produce invented figures.
    @Test
    void aSourceNeverReadSendsNoFigures() {
        provider.failing = true;
        var emitter = watcher();
        service.tick();

        assertThat(emitter.lastBox().box()).isNull();
        assertThat(emitter.lastBox().readAt()).isNull();
        assertThat(emitter.lastScores().games()).isEmpty();
    }
}
