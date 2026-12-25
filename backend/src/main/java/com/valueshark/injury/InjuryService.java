package com.valueshark.injury;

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

    /** Injuries change through the day and are loaded by hand for now. */
    static final Duration STALE_AFTER = Duration.ofHours(3);

    private final InjuryRepository injuries;
    private final Clock clock;

    public InjuryService(InjuryRepository injuries, Clock clock) {
        this.injuries = injuries;
        this.clock = clock;
    }

    /** Injured players on teams playing today, US Eastern. */
    @Transactional(readOnly = true)
    public InjuriesDto today() {
        LocalDate date = LocalDate.ofInstant(clock.instant(), EASTERN);
        Instant readAt = injuries.readAt().orElse(null);
        InjuryRepository.OfficialRead official = injuries.officialRead(date).orElse(null);
        boolean stale = isOld(readAt) || (official != null && isOld(official.readAt()));
        return new InjuriesDto(readAt, stale, injuries.scheduleRead(date),
                official == null ? null : official.reportAt(), injuries.teamNotes(date),
                injuries.findPlaying(date));
    }

    private boolean isOld(Instant readAt) {
        return readAt != null && Duration.between(readAt, clock.instant()).compareTo(STALE_AFTER) > 0;
    }
}
