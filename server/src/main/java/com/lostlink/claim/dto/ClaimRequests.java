package com.lostlink.claim.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class ClaimRequests {

    private ClaimRequests() {
    }

    public record CreateClaimRequest(
            @NotBlank(message = "Verification message is required")
            @Size(min = 5, max = 2000, message = "Verification message must be between 5 and 2000 characters")
            String verificationAnswer
    ) {
    }
}
