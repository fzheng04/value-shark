package com.valueshark.live;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.InputStream;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The fixtures are ESPN's responses of 25 Dec 2026, cut down to the parts read. */
class EspnNbaProviderTest {

    private static JsonNode fixture(String name) throws IOException {
        try (InputStream in = EspnNbaProviderTest.class.getResourceAsStream("/fixtures/" + name + ".json")) {
            return JsonMapper.shared().readTree(in);
        }
    }

    // Each parsed score retains its game state.
    @Test
    void readsEveryScoreWithItsState() throws IOException {
        var scores = EspnNbaProvider.parseScores(fixture("espn_scoreboard_20261225"));

        assertThat(scores).extracting(LiveGameProvider.SourceScore::state)
                .containsExactly("post", "post", "post", "in", "pre");
        assertThat(scores.getFirst())
                .isEqualTo(new LiveGameProvider.SourceScore(401909097, "post", "Final", 93, 91));
    }

    // Pregame responses contain no player lines or period scores.
    @Test
    void aGameNotStartedHasNoLinesOrPeriods() throws IOException {
        var box = EspnNbaProvider.parseBoxScore(fixture("espn_summary_pre"));

        assertThat(box.state()).isEqualTo("pre");
        assertThat(box.teams()).extracting(LiveDto.TeamBox::abbreviation).containsExactly("DEN", "GS");
        assertThat(box.teams()).allSatisfy(team -> {
            assertThat(team.players()).isEmpty();
            assertThat(team.periods()).isEmpty();
            assertThat(team.score()).isZero();
        });
    }

    // In-progress box scores list the away team first and starters before reserves.
    @Test
    void aGameInProgressPutsTheAwayTeamAndStartersFirst() throws IOException {
        var box = EspnNbaProvider.parseBoxScore(fixture("espn_summary_in"));
        var away = box.teams().getFirst();

        assertThat(box.state()).isEqualTo("in");
        assertThat(box.detail()).isEqualTo("End of 1st");
        assertThat(away.abbreviation()).isEqualTo("OKC");
        assertThat(away.score()).isEqualTo(26);
        assertThat(away.periods()).containsExactly("26");
        assertThat(away.players()).extracting(LiveDto.PlayerLine::name)
                .containsExactly("Isaiah Hartenstein", "Aday Mara", "Brooks Barnhizer");
        assertThat(away.players().getLast().didNotPlay()).isTrue();
        assertThat(away.players().getLast().stats()).isEmpty();
        assertThat(away.columns()).hasSameSizeAs(away.totals()).startsWith("MIN", "PTS", "FG");
    }

    // Final scores preserve the provider's game description.
    @Test
    void aFinalGameKeepsTheSourcesText() throws IOException {
        var box = EspnNbaProvider.parseBoxScore(fixture("espn_summary_post"));
        var away = box.teams().getFirst();

        assertThat(box.state()).isEqualTo("post");
        assertThat(away.score()).isEqualTo(93);
        assertThat(away.periods()).containsExactly("21", "33", "14", "25");
        assertThat(away.players().getFirst().stats()).startsWith("35", "7", "2-5");
    }

    // Incomplete provider responses fail instead of producing partial results.
    @Test
    void aResponseWithoutTheExpectedPartsIsAnError() {
        JsonNode empty = JsonMapper.shared().readTree("{}");

        assertThatThrownBy(() -> EspnNbaProvider.parseScores(empty)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> EspnNbaProvider.parseBoxScore(empty)).isInstanceOf(IllegalStateException.class);
    }
}
