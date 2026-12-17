package com.lostlink.auth;

import com.lostlink.common.security.JwtService;
import com.lostlink.common.security.UserPrincipal;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final String TEST_SECRET = "test-secret-key-at-least-64-characters-long-for-hmac-sha256-signing";

    @Test
    void generateAndParseAccessToken_roundTripsClaims() {
        JwtService jwtService = new JwtService(TEST_SECRET, 60_000);
        UUID userId = UUID.randomUUID();

        String token = jwtService.generateAccessToken(userId, "user@example.com", "USER");
        UserPrincipal parsed = jwtService.parseAccessToken(token);

        assertThat(parsed.userId()).isEqualTo(userId);
        assertThat(parsed.email()).isEqualTo("user@example.com");
        assertThat(parsed.role()).isEqualTo("USER");
    }

    @Test
    void constructor_withShortSecret_throwsIllegalState() {
        assertThatThrownBy(() -> new JwtService("too-short", 60_000))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void hashToken_isDeterministicAndDoesNotReturnPlaintext() {
        JwtService jwtService = new JwtService(TEST_SECRET, 60_000);
        String raw = jwtService.generateOpaqueRefreshToken();
        String hash1 = jwtService.hashToken(raw);
        String hash2 = jwtService.hashToken(raw);

        assertThat(hash1).isEqualTo(hash2).isNotEqualTo(raw).hasSize(64);
    }
}
