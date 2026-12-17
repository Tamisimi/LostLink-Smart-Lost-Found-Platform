package com.lostlink.claim.dto;

import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import com.lostlink.report.entity.ReportType;

import java.time.Instant;
import java.util.UUID;

public record ClaimResponse(
        UUID id,
        ClaimStatus status,
        String verificationAnswer,
        Instant createdAt,
        Instant updatedAt,
        ReportSummary report,
        UserSummary claimant
) {
    public record ReportSummary(
            UUID id,
            String title,
            ReportType reportType,
            UUID ownerId,
            String ownerName
    ) {
    }

    public record UserSummary(UUID id, String fullName) {
    }

    public static ClaimResponse from(Claim claim) {
        return new ClaimResponse(
                claim.getId(),
                claim.getStatus(),
                claim.getVerificationAnswer(),
                claim.getCreatedAt(),
                claim.getUpdatedAt(),
                new ReportSummary(
                        claim.getReport().getId(),
                        claim.getReport().getTitle(),
                        claim.getReport().getReportType(),
                        claim.getReport().getUser().getId(),
                        claim.getReport().getUser().getFullName()
                ),
                new UserSummary(
                        claim.getClaimant().getId(),
                        claim.getClaimant().getFullName()
                )
        );
    }
}
