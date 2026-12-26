package com.valueshark.live;

import java.time.LocalDate;
import java.util.List;

/** One sport's source of scores and box scores. */
public interface LiveGameProvider {

    /** A score under the source's own game id. */
    record SourceScore(long sourceGameId, String state, String detail, int awayScore, int homeScore) {
    }

    String sport();

    List<SourceScore> scores(LocalDate date);

    LiveDto.BoxScore boxScore(long sourceGameId);
}
