package com.devpilot.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class AnalyzeController {
    private final WebClient aiClient;

    public AnalyzeController(@Value("${ai.service.url}") String aiServiceUrl) {
        this.aiClient = WebClient.builder().baseUrl(aiServiceUrl).build();
    }

    public record AnalyzeRequest(
            @NotBlank @Size(max = 20000) String code,
            @Size(max = 40) String language,
            @NotBlank String mode) {}

    @PostMapping(value = "/analyze", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> analyze(@Valid @RequestBody AnalyzeRequest request) {
        String mode = request.mode().toLowerCase();
        if (!java.util.Set.of("explain", "review", "debug", "improve").contains(mode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported analysis mode.");
        }
        Map<String, Object> payload = Map.of(
                "code", request.code(),
                "language", request.language() == null ? "auto" : request.language(),
                "mode", mode
        );
        try {
            return aiClient.post().uri("/analyze").contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(payload).retrieve().bodyToMono(Map.class).block();
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "AI service is unavailable. Make sure the Python service is running.", ex);
        }
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        try {
            Map<?, ?> ai = aiClient.get().uri("/health").retrieve().bodyToMono(Map.class).block();
            return Map.of("status", "ok", "aiService", ai == null ? "unknown" : ai);
        } catch (Exception ex) {
            return Map.of("status", "degraded", "aiService", "unavailable");
        }
    }
}
