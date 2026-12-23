package com.vykronis.incident;

import com.vykronis.common.ApiResponse;
import com.vykronis.common.PageResponse;
import com.vykronis.common.TenantContext;
import com.vykronis.security.AuthPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/incidents")
public class IncidentController {
    private final IncidentService service;

    public IncidentController(IncidentService service) {
        this.service = service;
    }

    public record CreateReq(
            @NotBlank String title,
            String description,
            @NotBlank @Pattern(regexp = "P1|P2|P3|P4") String severity,
            UUID environmentId,
            String scenarioType,
            List<UUID> serviceIds,
            List<String> tags,
            Boolean isSynthetic
    ) {}
    public record PatchReq(String title, String description, String severity) {}
    public record AssignReq(@NotNull UUID assigneeId, String note) {}
    public record ResolveReq(@NotBlank String resolutionSummary) {}
    public record CloseReq(String reason) {}

    @GetMapping
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<PageResponse<Incident>> list(
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "detectedAt"));
        return ApiResponse.ok(PageResponse.from(service.list(TenantContext.requireTenantId(), severity, status, q, pageable)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('CREATE_INCIDENT') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> create(@Valid @RequestBody CreateReq req, @AuthenticationPrincipal AuthPrincipal actor) {
        return ApiResponse.ok(service.create(TenantContext.requireTenantId(), actor, req.title(), req.description(),
                req.severity(), req.environmentId(), req.scenarioType(), req.serviceIds(), req.tags(),
                Boolean.TRUE.equals(req.isSynthetic())));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.getById(TenantContext.requireTenantId(), id));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAuthority('ASSIGN_INCIDENT') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> patch(@PathVariable UUID id, @RequestBody PatchReq req,
                                       @AuthenticationPrincipal AuthPrincipal actor) {
        return ApiResponse.ok(service.update(TenantContext.requireTenantId(), id, actor, req.title(), req.description(), req.severity()));
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasAuthority('ASSIGN_INCIDENT') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> assign(@PathVariable UUID id, @Valid @RequestBody AssignReq req,
                                        @AuthenticationPrincipal AuthPrincipal actor) {
        return ApiResponse.ok(service.assign(TenantContext.requireTenantId(), id, actor, req.assigneeId(), req.note()));
    }

    @PostMapping("/{id}/acknowledge")
    @PreAuthorize("hasAuthority('ASSIGN_INCIDENT') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> acknowledge(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal actor) {
        return ApiResponse.ok(service.acknowledge(TenantContext.requireTenantId(), id, actor));
    }

    @PostMapping("/{id}/resolve")
    @PreAuthorize("hasAuthority('ASSIGN_INCIDENT') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> resolve(@PathVariable UUID id, @Valid @RequestBody ResolveReq req,
                                         @AuthenticationPrincipal AuthPrincipal actor) {
        return ApiResponse.ok(service.resolve(TenantContext.requireTenantId(), id, actor, req.resolutionSummary()));
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAuthority('ASSIGN_INCIDENT') or hasRole('SUPER_ADMIN')")
    public ApiResponse<Incident> close(@PathVariable UUID id, @RequestBody(required = false) CloseReq req,
                                       @AuthenticationPrincipal AuthPrincipal actor) {
        return ApiResponse.ok(service.close(TenantContext.requireTenantId(), id, actor, req != null ? req.reason() : "Closed"));
    }

    @GetMapping("/{id}/timeline")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<List<Map<String, Object>>> timeline(@PathVariable UUID id) {
        return ApiResponse.ok(service.getTimeline(TenantContext.requireTenantId(), id));
    }

    @GetMapping("/{id}/evidence")
    @PreAuthorize("hasAuthority('VIEW_INCIDENTS') or hasRole('SUPER_ADMIN')")
    public ApiResponse<List<Map<String, Object>>> evidence(@PathVariable UUID id) {
        return ApiResponse.ok(service.getEvidence(TenantContext.requireTenantId(), id));
    }
}
