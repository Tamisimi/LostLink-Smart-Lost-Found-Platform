package com.lostlink.report.dto;

import com.lostlink.location.entity.Location;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportImage;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ReportResponse(
        UUID id,
        String title,
        String description,
        ReportType reportType,
        ReportStatus status,
        String color,
        Instant eventTime,
        Instant createdAt,
        Instant updatedAt,
        CategorySummary category,
        LocationSummary location,
        AuthorSummary author,
        List<ImageSummary> images
) {
    public record CategorySummary(UUID id, String name, String slug) {
    }

    public record LocationSummary(
            UUID id,
            String province,
            String district,
            String addressLabel,
            Double latitude,
            Double longitude
    ) {
        public static LocationSummary from(Location loc) {
            if (loc == null) {
                return null;
            }
            return new LocationSummary(
                    loc.getId(),
                    loc.getProvince(),
                    loc.getDistrict(),
                    loc.getAddressLabel(),
                    loc.getLatitude(),
                    loc.getLongitude()
            );
        }
    }

    public record AuthorSummary(UUID id, String fullName) {
    }

    public record ImageSummary(UUID id, String imageUrl, String publicId, int displayOrder) {
        public static ImageSummary from(ReportImage image) {
            return new ImageSummary(
                    image.getId(),
                    image.getImageUrl(),
                    image.getPublicId(),
                    image.getDisplayOrder()
            );
        }
    }

    public static ReportResponse from(Report report) {
        return from(report, List.of());
    }

    public static ReportResponse from(Report report, List<ReportImage> images) {
        return new ReportResponse(
                report.getId(),
                report.getTitle(),
                report.getDescription(),
                report.getReportType(),
                report.getStatus(),
                report.getColor(),
                report.getEventTime(),
                report.getCreatedAt(),
                report.getUpdatedAt(),
                new CategorySummary(
                        report.getCategory().getId(),
                        report.getCategory().getName(),
                        report.getCategory().getSlug()
                ),
                LocationSummary.from(report.getLocation()),
                new AuthorSummary(
                        report.getUser().getId(),
                        report.getUser().getFullName()
                ),
                images == null ? List.of() : images.stream().map(ImageSummary::from).toList()
        );
    }
}
