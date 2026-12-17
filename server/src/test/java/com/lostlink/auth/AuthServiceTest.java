package com.lostlink.auth;

import com.lostlink.auth.dto.AuthRequests.RegisterRequest;
import com.lostlink.auth.entity.RefreshToken;
import com.lostlink.auth.repository.RefreshTokenRepository;
import com.lostlink.auth.service.AuthService;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.security.JwtService;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    private final JwtService jwtService = new JwtService(
            "test-secret-key-at-least-64-characters-long-for-hmac-sha256-signing", 900_000);

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, refreshTokenRepository, passwordEncoder, jwtService);
        ReflectionTestUtils.setField(authService, "refreshExpirationMs", 604_800_000L);
    }

    @Test
    void register_createsUserAndIssuesTokens() {
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        var result = authService.register(new RegisterRequest("Alice", "Alice@Example.com", "StrongPass123"));

        assertThat(result.response().accessToken()).isNotBlank();
        assertThat(result.response().user().email()).isEqualTo("alice@example.com");
        assertThat(result.rawRefreshToken()).isNotBlank();
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void refresh_whenRevokedTokenReplayed_revokesAllUserTokens() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("alice@example.com");

        RefreshToken revoked = new RefreshToken();
        revoked.setUser(user);
        revoked.setTokenHash(jwtService.hashToken("replayed-token"));
        revoked.setExpiresAt(Instant.now().plusSeconds(3600));
        revoked.setRevokedAt(Instant.now().minusSeconds(60));

        when(refreshTokenRepository.findByTokenHash(revoked.getTokenHash())).thenReturn(Optional.of(revoked));

        assertThatThrownBy(() -> authService.refresh("replayed-token"))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_REFRESH_TOKEN);

        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(user.getId()), any(Instant.class));
    }
}
