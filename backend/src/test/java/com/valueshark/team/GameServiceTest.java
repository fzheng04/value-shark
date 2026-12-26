package com.valueshark.team;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class GameServiceTest {

    // 03:00 UTC on the 26th is still the 25th in US Eastern time
    private static final Instant NOW = Instant.parse("2026-12-26T03:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 25);

    private final GameRepository repository = mock(GameRepository.class);
    private final GameService service = new GameService(repository, Clock.fixed(NOW, ZoneOffset.UTC));

    // An omitted date resolves to today's date in Eastern time.
    @Test
    void defaultsToTheEasternDate() {
        assertThat(service.gamesOn(null).date()).isEqualTo(TODAY);
    }

    // A missing schedule is distinct from an outdated one.
    @Test
    void neverReadIsNotStale() {
        GamesDto result = service.gamesOn(TODAY);
        assertThat(result.readAt()).isNull();
        assertThat(result.stale()).isFalse();
    }

    // The schedule becomes stale after twelve hours.
    @Test
    void goesStaleAfterTwelveHours() {
        when(repository.readAt(TODAY)).thenReturn(Optional.of(NOW.minus(GameService.STALE_AFTER)));
        assertThat(service.gamesOn(TODAY).stale()).isFalse();

        when(repository.readAt(TODAY)).thenReturn(Optional.of(NOW.minus(GameService.STALE_AFTER).minusSeconds(1)));
        assertThat(service.gamesOn(TODAY).stale()).isTrue();
    }
}
