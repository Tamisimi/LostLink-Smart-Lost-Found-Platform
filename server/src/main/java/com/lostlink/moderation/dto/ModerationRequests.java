package com.lostlink.moderation.dto;

import com.lostlink.moderation.entity.ModerationReason;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ModerationRequests {

    private ModerationRequests() {
    }

    public record CreateModerationRequest(
            @NotNull(message = "Reason is required")
            ModerationReason reason,

            @Size(max = 2000, message = "Details must be at most 2000 characters")
            String details
    ) {
    }
}
