#!/usr/bin/env bash
# Scheduled ingest: today's games and current injuries, or with `roster` the team rosters.
# Appended to ingest/ingest.log.
# cron does not activate a virtualenv, so name the Python to use (set PYTHON to change it).
cd "$(dirname "$0")" || exit 1
python="${PYTHON:-$HOME/.venv/bin/python}"
exec >>ingest.log 2>&1
# Skip this run if the last one is still going.
exec 9<run.sh
flock -w 300 9 || { echo "$(date '+%F %T') skipped, still running"; exit 0; }
module="ingest${1:+.$1}"
echo "$(date '+%F %T') start $module"
timeout 600 "$python" -m "$module"
status=$?
echo "$(date '+%F %T') end, exit $status"
exit $status
