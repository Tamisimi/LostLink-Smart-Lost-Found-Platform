package com.lostlink.common.security;

import java.util.UUID;

public record UserPrincipal(
        UUID userId,
        String email,
        String role
) {
}
