package com.valueshark.player;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class HeadshotService {

    private final HeadshotRepository players;
    private final Path folder;

    public HeadshotService(HeadshotRepository players, @Value("${valueshark.headshots-dir}") String folder) {
        this.players = players;
        // Not injected as a Path: Spring would read it as a web resource, where ".." is not allowed.
        this.folder = Path.of(folder);
    }

    /** The picture ingest saved for this player, if it saved one. Files are named by ESPN ID. */
    public Optional<Path> find(long playerId) {
        return players.espnId(playerId)
                .map(espnId -> folder.resolve(espnId + ".png"))
                .filter(Files::isRegularFile);
    }
}
