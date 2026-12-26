package com.valueshark.player;

import java.time.Duration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HeadshotController {

    private final HeadshotService headshots;

    public HeadshotController(HeadshotService headshots) {
        this.headshots = headshots;
    }

    @GetMapping("/api/players/{id}/headshot")
    public ResponseEntity<Resource> headshot(@PathVariable long id) {
        return headshots.find(id)
                .map(file -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_PNG)
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(1)))
                        .<Resource>body(new FileSystemResource(file)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
