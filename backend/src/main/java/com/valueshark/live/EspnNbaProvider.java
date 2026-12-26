package com.valueshark.live;

import java.net.http.HttpClient;
import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** ESPN's unofficial NBA feed: private use only, and its shape can change without notice. */
@Component
public class EspnNbaProvider implements LiveGameProvider {

    private static final String BASE = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";
    private static final Duration TIMEOUT = Duration.ofSeconds(4);

    private final RestClient http;
    private final JsonMapper json = JsonMapper.builder().build();

    public EspnNbaProvider() {
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(TIMEOUT).build());
        factory.setReadTimeout(TIMEOUT);
        this.http = RestClient.builder().requestFactory(factory).baseUrl(BASE).build();
    }

    @Override
    public String sport() {
        return "nba";
    }

    @Override
    public List<SourceScore> scores(LocalDate date) {
        return parseScores(get("/scoreboard?dates=" + date.format(DateTimeFormatter.BASIC_ISO_DATE)));
    }

    @Override
    public LiveDto.BoxScore boxScore(long sourceGameId) {
        return parseBoxScore(get("/summary?event=" + sourceGameId));
    }

    private JsonNode get(String path) {
        return json.readTree(http.get().uri(path).retrieve().body(String.class));
    }

    static List<SourceScore> parseScores(JsonNode root) {
        var scores = new ArrayList<SourceScore>();
        for (JsonNode event : required(root, "events")) {
            JsonNode status = event.path("status");
            JsonNode competitors = event.path("competitions").path(0).path("competitors");
            scores.add(new SourceScore(
                    Long.parseLong(required(event, "id").asString()),
                    state(status),
                    detail(status),
                    points(side(competitors, "away")),
                    points(side(competitors, "home"))));
        }
        return scores;
    }

    static LiveDto.BoxScore parseBoxScore(JsonNode root) {
        JsonNode competition = required(root, "header").path("competitions").path(0);
        JsonNode status = required(competition, "status");
        JsonNode competitors = competition.path("competitors");
        var teams = new ArrayList<LiveDto.TeamBox>();
        for (String homeAway : List.of("away", "home")) {
            teams.add(team(side(competitors, homeAway), root.path("boxscore").path("players")));
        }
        return new LiveDto.BoxScore(state(status), detail(status), teams);
    }

    /** Before tip-off there are no player statistics, so the team has no lines. */
    private static LiveDto.TeamBox team(JsonNode competitor, JsonNode boxes) {
        String abbreviation = competitor.path("team").path("abbreviation").asString("");
        JsonNode statistics = JsonMapper.shared().missingNode();
        for (JsonNode box : boxes) {
            if (box.path("team").path("abbreviation").asString("").equals(abbreviation)) {
                statistics = box.path("statistics").path(0);
            }
        }
        var players = new ArrayList<LiveDto.PlayerLine>();
        for (JsonNode line : statistics.path("athletes")) {
            JsonNode athlete = line.path("athlete");
            players.add(new LiveDto.PlayerLine(
                    Long.parseLong(athlete.path("id").asString("0")),
                    athlete.path("displayName").asString(""),
                    line.path("starter").asBoolean(false),
                    line.path("didNotPlay").asBoolean(false),
                    texts(line.path("stats"))));
        }
        players.sort(Comparator.comparing((LiveDto.PlayerLine p) -> !p.starter()));
        var periods = new ArrayList<String>();
        competitor.path("linescores").forEach(p -> periods.add(p.path("displayValue").asString("")));
        return new LiveDto.TeamBox(abbreviation, points(competitor), periods, texts(statistics.path("names")),
                players, texts(statistics.path("totals")));
    }

    private static List<String> texts(JsonNode array) {
        var texts = new ArrayList<String>();
        array.forEach(value -> texts.add(value.asString("")));
        return texts;
    }

    /** A response without the parts we read is an error, not an empty result. */
    private static JsonNode required(JsonNode node, String field) {
        JsonNode value = node.path(field);
        if (value.isMissingNode()) {
            throw new IllegalStateException("ESPN response has no " + field);
        }
        return value;
    }

    private static JsonNode side(JsonNode competitors, String homeAway) {
        for (JsonNode competitor : competitors) {
            if (competitor.path("homeAway").asString("").equals(homeAway)) {
                return competitor;
            }
        }
        throw new IllegalStateException("ESPN response has no " + homeAway + " team");
    }

    private static int points(JsonNode competitor) {
        return Integer.parseInt(competitor.path("score").asString("0"));
    }

    /** A postponed or cancelled game is not completed, so it has no result to show. */
    private static String state(JsonNode status) {
        if (status.path("type").path("completed").asBoolean(false)) {
            return "post";
        }
        return status.path("type").path("state").asString("").equals("in") ? "in" : "pre";
    }

    private static String detail(JsonNode status) {
        return status.path("type").path("shortDetail").asString("");
    }
}
