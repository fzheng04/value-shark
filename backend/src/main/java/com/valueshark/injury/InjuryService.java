package com.valueshark.injury;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InjuryService {

    static final ZoneId EASTERN = ZoneId.of("America/New_York");

    /** A player averaging fewer minutes than this is left out. */
    static final BigDecimal MINIMUM_MINUTES = BigDecimal.valueOf(24);

    /** Injuries change through the day and are loaded by hand for now. */
    static final Duration STALE_AFTER = Duration.ofHours(3);

    private final InjuryRepository injuries;
    private final Clock clock;

    public InjuryService(InjuryRepository injuries, Clock clock) {
        this.injuries = injuries;
        this.clock = clock;
    }

    /** Injured regulars on teams playing today, US Eastern. */
    @Transactional(readOnly = true)
    public InjuriesDto today() {
        LocalDate date = LocalDate.ofInstant(clock.instant(), EASTERN);
        Instant readAt = injuries.readAt().orElse(null);
        InjuryRepository.OfficialRead official = injuries.officialRead(date).orElse(null);
        boolean stale = isOld(readAt) || (official != null && isOld(official.readAt()));
        return new InjuriesDto(readAt, stale, injuries.scheduleRead(date), MINIMUM_MINUTES,
                official == null ? null : official.reportAt(), injuries.teamsWithoutReport(date),
                injuries.findPlaying(date, MINIMUM_MINUTES));
    }

    private boolean isOld(Instant readAt) {
        return readAt != null && Duration.between(readAt, clock.instant()).compareTo(STALE_AFTER) > 0;
    }
}
