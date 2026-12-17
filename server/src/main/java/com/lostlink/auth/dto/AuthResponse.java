package com.lostlink.auth.dto;

import com.lostlink.user.entity.User;

import java.util.UUID;

public record AuthResponse(
        String accessToken,
        UserSummary user
) {
    public record UserSummary(
            UUID id,
            String email,
            String fullName,
            String role
    ) {
        public static UserSummary from(User user) {
            return new UserSummary(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
        }
    }
}
