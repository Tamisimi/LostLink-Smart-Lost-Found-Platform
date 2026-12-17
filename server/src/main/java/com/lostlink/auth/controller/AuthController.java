package com.lostlink.auth.controller;

import com.lostlink.auth.dto.AuthRequests.LoginRequest;
import com.lostlink.auth.dto.AuthRequests.RegisterRequest;
import com.lostlink.auth.dto.AuthResponse;
import com.lostlink.auth.dto.AuthResponse.UserSummary;
import com.lostlink.auth.service.AuthService;
import com.lostlink.auth.service.AuthService.AuthResult;
import com.lostlink.common.response.ApiResponse;
import com.lostlink.common.security.UserPrincipal;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String REFRESH_COOKIE_NAME = "refresh_token";

    private final AuthService authService;

    @Value("${app.jwt.refresh-expiration-ms}")
    private long refreshExpirationMs;

    @Value("${spring.profiles.active:dev}")
    private String activeProfile;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response) {
        AuthResult result = authService.register(request);
        attachRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(refreshExpirationMs));
        return ApiResponse.ok("Registration successful", result.response());
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {
        AuthResult result = authService.login(request);
        attachRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(refreshExpirationMs));
        return ApiResponse.ok("Login successful", result.response());
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshToken,
            HttpServletResponse response) {
        AuthResult result = authService.refresh(refreshToken);
        attachRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(refreshExpirationMs));
        return ApiResponse.ok("Token refreshed", result.response());
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @AuthenticationPrincipal UserPrincipal principal,
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshToken,
            HttpServletResponse response) {
        authService.logout(principal != null ? principal.userId() : null, refreshToken);
        attachRefreshCookie(response, "", Duration.ZERO);
        return ApiResponse.ok("Logged out", null);
    }

    @GetMapping("/me")
    public ApiResponse<UserSummary> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(authService.getCurrentUser(principal.userId()));
    }

    private void attachRefreshCookie(HttpServletResponse response, String value, Duration maxAge) {
        boolean isProd = "prod".equalsIgnoreCase(activeProfile);
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(isProd)
                .sameSite(isProd ? "None" : "Lax")
                .path("/api/v1/auth")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
