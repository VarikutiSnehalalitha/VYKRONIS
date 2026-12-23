package com.vykronis.remediation;

import com.vykronis.common.ApiException;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Set;

/**
 * Authoritative remediation safety policy engine.
 * Enforces strict action allowlisting, parameter validation, kill switch checks,
 * and prevents any unrestricted shell/SQL/infrastructure execution.
 */
@Component
public class RemediationSafetyEngine {
    public static final Set<String> ALLOWED_ACTIONS = Set.of(
            "RESTART_SERVICE",
            "SCALE_DEPLOYMENT",
            "ROLLBACK_DEPLOYMENT",
            "CLEAR_CACHE",
            "DISABLE_FEATURE_FLAG",
            "RUN_DIAGNOSTICS",
            "REVERT_CONFIG"
    );

    public static final Set<String> FORBIDDEN_PARAM_KEYS = Set.of(
            "command", "shell", "bash", "sh", "sql", "query", "script", "exec", "eval", "kube_raw"
    );

    public String classifyRisk(String actionType, boolean isProductionEnv) {
        validateActionAllowed(actionType);
        return switch (actionType) {
            case "RUN_DIAGNOSTICS" -> "LOW";
            case "CLEAR_CACHE", "DISABLE_FEATURE_FLAG" -> isProductionEnv ? "MEDIUM" : "LOW";
            case "RESTART_SERVICE", "SCALE_DEPLOYMENT" -> isProductionEnv ? "HIGH" : "MEDIUM";
            case "ROLLBACK_DEPLOYMENT", "REVERT_CONFIG" -> isProductionEnv ? "CRITICAL" : "HIGH";
            default -> throw ApiException.badRequest("Unsupported remediation action type: " + actionType);
        };
    }

    public void validateActionAllowed(String actionType) {
        if (actionType == null || !ALLOWED_ACTIONS.contains(actionType.toUpperCase())) {
            throw ApiException.forbidden(
                    "Action type '" + actionType + "' is NOT in the VYKRONIS allowlist. " +
                    "Unrestricted shell, SQL, and arbitrary infrastructure commands are prohibited."
            );
        }
    }

    public void validateParameters(String actionType, Map<String, Object> params) {
        validateActionAllowed(actionType);
        if (params == null) return;
        for (String key : params.keySet()) {
            String lower = key.toLowerCase();
            if (FORBIDDEN_PARAM_KEYS.contains(lower)) {
                throw ApiException.forbidden("Forbidden parameter key detected: " + key);
            }
        }
        if ("SCALE_DEPLOYMENT".equals(actionType) && params.containsKey("replicas")) {
            int replicas = Integer.parseInt(String.valueOf(params.get("replicas")));
            if (replicas < 1 || replicas > 50) {
                throw ApiException.badRequest("Scale replicas must be between 1 and 50");
            }
        }
    }

    public void assertKillSwitchInactive(boolean killSwitchActive) {
        if (killSwitchActive) {
            throw ApiException.forbidden("Production emergency kill switch is ACTIVE. All automated and manual remediations are halted.");
        }
    }

    public boolean requiresHumanApproval(String riskLevel, boolean dryRun) {
        if (dryRun) return false;
        return !"LOW".equalsIgnoreCase(riskLevel);
    }
}
