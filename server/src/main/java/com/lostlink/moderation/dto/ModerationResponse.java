package com.lostlink.moderation.dto;

import com.lostlink.moderation.entity.ModerationReason;
import com.lostlink.moderation.entity.ModerationReport;
import com.lostlink.moderation.entity.ModerationStatus;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;

import java.time.Instant;
import java.util.UUID;

public record ModerationResponse(
        UUID id,
        ModerationReason reason,
        String details,
        ModerationStatus status,
        Instant createdAt,
        Instant resolvedAt,
        ReporterSummary reporter,
        TargetReportSummary targetReport
) {
    public record ReporterSummary(UUID id, String fullName, String email) {
    }

    public record TargetReportSummary(
            UUID id,
            String title,
            ReportType reportType,
            ReportStatus status,
            UUID ownerId,
            String ownerName
    ) {
    }

    public static ModerationResponse from(ModerationReport mod) {
        return new ModerationResponse(
                mod.getId(),
                mod.getReason(),
                mod.getDetails(),
                mod.getStatus(),
                mod.getCreatedAt(),
                mod.getResolvedAt(),
                new ReporterSummary(
                        mod.getReporter().getId(),
                        mod.getReporter().getFullName(),
                        mod.getReporter().getEmail()
                ),
                new TargetReportSummary(
                        mod.getTargetReport().getId(),
                        mod.getTargetReport().getTitle(),
                        mod.getTargetReport().getReportType(),
                        mod.getTargetReport().getStatus(),
                        mod.getTargetReport().getUser().getId(),
                        mod.getTargetReport().getUser().getFullName()
                )
        );
    }
}
