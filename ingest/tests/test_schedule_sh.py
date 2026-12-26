"""Drive the actual container scheduler with a fake clock and no network calls."""

import subprocess
from pathlib import Path


# The scheduler runs at midnight, catches missed rollovers and keeps daytime jobs.
def test_midnight_and_missed_midnight():
    clock = """
    tick=0
    days=(2026-12-26 2026-12-27 2026-12-27 2026-12-28 2026-12-28 2026-12-28)
    times=(23:59 00:00 00:01 01:20 10:15 10:30)
    date() {
      case "$1" in
        +%F) echo "${days[tick]}" ;;
        +%S) echo 59 ;;
        '+%F %H:%M') echo "${days[tick]} ${times[tick]}" ;;
      esac
    }
    sleep() { ((++tick < 6)) || exit 0; }
    timeout() { echo "job ${times[tick]} $4"; }
    source ./schedule.sh
    """
    result = subprocess.run(["bash", "-c", clock], cwd=Path(__file__).parents[1],
                            capture_output=True, text=True, check=True, timeout=5)
    assert [line for line in result.stdout.splitlines() if line.startswith("job ")] == [
        "job 23:59 ingest.roster", "job 23:59 ingest", "job 00:00 ingest",
        "job 01:20 ingest", "job 10:15 ingest.roster", "job 10:30 ingest",
    ]
