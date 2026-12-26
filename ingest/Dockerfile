FROM python:3.13-slim-bookworm
WORKDIR /app/ingest
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY ingest ingest
COPY schedule.sh .
# Owned by the user below, so headshots can be written to it.
RUN mkdir headshots && chown 1000:1000 headshots
USER 1000:1000
CMD ["bash", "schedule.sh"]
