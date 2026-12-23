package com.vykronis.remediation;

import com.vykronis.common.ApiException;
import org.junit.jupiter.api.Test;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;

class RemediationSafetyEngineTest {
    private final RemediationSafetyEngine engine = new RemediationSafetyEngine();

    @Test
    void allowsOnlyAllowlistedActions() {
        assertDoesNotThrow(() -> engine.validateActionAllowed("RESTART_SERVICE"));
        assertDoesNotThrow(() -> engine.validateActionAllowed("ROLLBACK_DEPLOYMENT"));
        assertThrows(ApiException.class, () -> engine.validateActionAllowed("RUN_SHELL_SCRIPT"));
        assertThrows(ApiException.class, () -> engine.validateActionAllowed("EXECUTE_SQL"));
    }

    @Test
    void rejectsForbiddenParameters() {
        assertThrows(ApiException.class, () ->
                engine.validateParameters("RUN_DIAGNOSTICS", Map.of("command", "rm -rf /")));
        assertThrows(ApiException.class, () ->
                engine.validateParameters("REVERT_CONFIG", Map.of("sql", "DROP TABLE incidents")));
    }

    @Test
    void enforcesReplicaBounds() {
        assertDoesNotThrow(() -> engine.validateParameters("SCALE_DEPLOYMENT", Map.of("replicas", 6)));
        assertThrows(ApiException.class, () -> engine.validateParameters("SCALE_DEPLOYMENT", Map.of("replicas", 0)));
        assertThrows(ApiException.class, () -> engine.validateParameters("SCALE_DEPLOYMENT", Map.of("replicas", 500)));
    }

    @Test
    void blocksExecutionWhenKillSwitchActive() {
        assertThrows(ApiException.class, () -> engine.assertKillSwitchInactive(true));
        assertDoesNotThrow(() -> engine.assertKillSwitchInactive(false));
    }

    @Test
    void classifiesProductionRiskAndApprovalRequirement() {
        assertEquals("LOW", engine.classifyRisk("RUN_DIAGNOSTICS", true));
        assertEquals("CRITICAL", engine.classifyRisk("ROLLBACK_DEPLOYMENT", true));
        assertTrue(engine.requiresHumanApproval("HIGH", false));
        assertFalse(engine.requiresHumanApproval("HIGH", true));
        assertFalse(engine.requiresHumanApproval("LOW", false));
    }
}
