package com.valueshark.injury;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Every injured player on teams playing on one date. A null readAt means ESPN's list was never read,
 * scheduleLoaded false means we do not know who plays that day, and a null nbaReportAt means no
 * official report is stored for it.
 */
public record InjuriesDto(Instant readAt, boolean stale, boolean scheduleLoaded,
        Instant nbaReportAt, List<TeamNote> teamNotes, List<Injury> injuries) {

    /** carriedFrom is the date of the report shown for a team that has not filed, or null if none. */
    public record TeamNote(String team, boolean filed, LocalDate carriedFrom, int unmatched) {
    }

    /**
     * status and reason are the official report's. carriedFrom is that report's date when the team
     * has not filed for this one, else null. bodyPart, note and reportedAt are ESPN's.
     * minutesSeason is the end year of the season the average comes from. All three are null for a
     * player with no minutes this season or last.
     */
    public record Injury(long playerId, String name, String team, long gameId, String status, LocalDate carriedFrom,
            String reason, String bodyPart, String note, Instant reportedAt, BigDecimal averageMinutes,
            Integer minutesGames, Integer minutesSeason) {
    }
}
