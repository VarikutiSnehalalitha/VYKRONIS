package com.vykronis.identity;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Set;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 10, max = 128) String password,
            @NotBlank @Size(min = 2, max = 160) String fullName,
            @NotBlank @Size(min = 2, max = 160) String organizationName
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password,
            UUID organizationId
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}
    public record ForgotPasswordRequest(@NotBlank @Email String email) {}
    public record ResetPasswordRequest(@NotBlank String token, @NotBlank @Size(min = 10, max = 128) String newPassword) {}

    public record AuthTokensResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            long expiresInSeconds,
            UserProfileResponse user
    ) {}

    public record UserProfileResponse(
            UUID id,
            String email,
            String fullName,
            UUID organizationId,
            String organizationName,
            Set<String> roles,
            Set<String> permissions
    ) {}

    public record CreateOrganizationRequest(
            @NotBlank @Size(min = 2, max = 160) String name,
            @Size(max = 40) String planTier,
            Boolean demoModeEnabled
    ) {}

    public record UpdateOrganizationRequest(
            @Size(min = 2, max = 160) String name,
            Boolean demoModeEnabled,
            Integer maxServices,
            Integer maxUsers,
            Integer monthlyAiBudget
    ) {}

    public record KillSwitchRequest(boolean active, String reason) {}
}
