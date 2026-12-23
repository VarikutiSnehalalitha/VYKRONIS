package com.vykronis.security;

import com.vykronis.identity.SessionRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class SessionValidationService {
    private final SessionRepository sessionRepository;

    public SessionValidationService(SessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    public boolean isSessionActive(UUID sessionId) {
        return sessionRepository.findById(sessionId)
                .map(s -> !s.isRevoked() && s.getExpiresAt().isAfter(Instant.now()))
                .orElse(false);
    }
}
