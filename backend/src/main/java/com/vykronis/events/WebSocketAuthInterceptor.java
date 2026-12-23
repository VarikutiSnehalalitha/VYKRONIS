package com.vykronis.events;

import com.vykronis.security.AuthPrincipal;
import com.vykronis.security.JwtService;
import com.vykronis.security.SessionValidationService;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Enforces JWT authentication on WebSocket CONNECT and tenant isolation on SUBSCRIBE.
 * Clients may only subscribe to /topic/org/{theirOrgId}/**
 */
@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {
    private final JwtService jwtService;
    private final SessionValidationService sessionValidation;

    public WebSocketAuthInterceptor(JwtService jwtService, SessionValidationService sessionValidation) {
        this.jwtService = jwtService;
        this.sessionValidation = sessionValidation;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) return message;

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            List<String> authHeaders = accessor.getNativeHeader("Authorization");
            if (authHeaders == null || authHeaders.isEmpty() || !authHeaders.get(0).startsWith("Bearer ")) {
                throw new AccessDeniedException("Missing WebSocket Bearer token");
            }
            AuthPrincipal principal = jwtService.parseAccessToken(authHeaders.get(0).substring(7));
            if (!sessionValidation.isSessionActive(principal.sessionId())) {
                throw new AccessDeniedException("Session revoked or expired");
            }
            accessor.setUser(new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            String dest = accessor.getDestination();
            if (accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth
                    && auth.getPrincipal() instanceof AuthPrincipal p) {
                if (dest == null || !dest.startsWith("/topic/org/" + p.organizationId())) {
                    throw new AccessDeniedException("Cross-tenant WebSocket subscription denied");
                }
            } else {
                throw new AccessDeniedException("Unauthenticated WebSocket subscription");
            }
        }
        return message;
    }
}
