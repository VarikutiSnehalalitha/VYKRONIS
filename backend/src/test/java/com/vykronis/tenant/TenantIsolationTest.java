package com.vykronis.tenant;

import com.vykronis.common.ApiException;
import com.vykronis.common.TenantContext;
import com.vykronis.incident.Incident;
import com.vykronis.incident.IncidentRepository;
import com.vykronis.incident.IncidentService;
import com.vykronis.common.TenantTransactionService;
import com.vykronis.audit.AuditService;
import com.vykronis.events.DomainEventPublisher;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TenantIsolationTest {
    @Mock private IncidentRepository incidentRepo;
    @Mock private TenantTransactionService tenantTx;
    @Mock private AuditService auditService;
    @Mock private DomainEventPublisher eventPublisher;

    @AfterEach
    void cleanup() {
        TenantContext.clear();
    }

    @Test
    void requireTenantIdThrowsWhenUnauthenticated() {
        assertThrows(ApiException.class, TenantContext::requireTenantId);
    }

    @Test
    void preventsCrossTenantIncidentLookup() {
        UUID tenantA = UUID.randomUUID();
        UUID tenantB = UUID.randomUUID();
        UUID incidentId = UUID.randomUUID();

        when(tenantTx.executeInTenant(any(UUID.class), any()))
                .thenAnswer(inv -> ((Supplier<?>) inv.getArgument(1)).get());
        when(incidentRepo.findByIdAndOrganizationId(incidentId, tenantB)).thenReturn(Optional.empty());

        IncidentService service = new IncidentService(incidentRepo, tenantTx, auditService, eventPublisher);
        assertThrows(ApiException.class, () -> service.getById(tenantB, incidentId));

        Incident inc = new Incident();
        inc.setOrganizationId(tenantA);
        inc.setIncidentKey("INC-0001");
        when(incidentRepo.findByIdAndOrganizationId(incidentId, tenantA)).thenReturn(Optional.of(inc));
        assertEquals("INC-0001", service.getById(tenantA, incidentId).getIncidentKey());
    }
}
