#!/usr/bin/env bash
# The ingest container's schedule, in place of cron: games, injuries, averages and news at midnight and every half hour from
# 10 am to 11:30 pm, rosters at 10:15 am. Times are in TZ. Both also run when the container starts.

run() {
  echo "$(date '+%F %T') start $1"
  timeout 600 python -m "$1"
  status=$?  # before $(date) replaces it
  echo "$(date '+%F %T') end $1, exit $status"
}

# Rosters first: the averages are only stored for players already on one.
run ingest.roster
last_day=$(date +%F)
run ingest
while true; do
  # Wake at the start of the next minute.
  sleep $((60 - 10#$(date +%S)))
  # Catch a missed midnight if the previous job ran late or the machine slept.
  read -r day now <<< "$(date '+%F %H:%M')"
  if [[ "$now" == 10:15 ]]; then
    run ingest.roster
  fi
  if [[ "$day" != "$last_day" || "$now" =~ ^(1[0-9]|2[0-3]):(00|30)$ ]]; then
    last_day=$day
    run ingest
  fi
done
