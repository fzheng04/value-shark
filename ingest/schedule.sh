#!/usr/bin/env bash
# The ingest container's schedule, in place of cron: games, injuries and averages every half hour from
# 10 am to 11:30 pm, rosters at 10:15 am. Times are in TZ. Both also run when the container starts.

run() {
  echo "$(date '+%F %T') start $1"
  timeout 600 python -m "$1"
  status=$?  # before $(date) replaces it
  echo "$(date '+%F %T') end $1, exit $status"
}

# Rosters first: the averages are only stored for players already on one.
run ingest.roster
run ingest
while true; do
  # Wake at the start of the next minute.
  sleep $((60 - 10#$(date +%S)))
  now=$(date +%H:%M)
  case $now in
    10:15) run ingest.roster ;;
    1[0-9]:00 | 1[0-9]:30 | 2[0-3]:00 | 2[0-3]:30) run ingest ;;
  esac
done
