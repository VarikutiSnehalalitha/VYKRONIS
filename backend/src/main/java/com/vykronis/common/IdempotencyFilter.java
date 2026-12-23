package com.vykronis.common;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * lightweight idempotency guard for mutating API requests carrying Idempotency-Key header.
 */
@Component
public class IdempotencyFilter extends OncePerRequestFilter {
    private static final Set<String> PROCESSED_KEYS = ConcurrentHashMap.newKeySet();

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String key = req.getHeader("Idempotency-Key");
        if (key != null && !key.isBlank() && ("POST".equals(req.getMethod()) || "PUT".equals(req.getMethod()))) {
            String scoped = req.getRequestURI() + ":" + key.trim();
            if (!PROCESSED_KEYS.add(scoped)) {
                res.setStatus(409);
                res.setContentType("application/json");
                res.getWriter().write("{\"success\":false,\"code\":\"DUPLICATE_REQUEST\",\"message\":\"Duplicate Idempotency-Key\"}");
                return;
            }
        }
        chain.doFilter(req, res);
    }
}
