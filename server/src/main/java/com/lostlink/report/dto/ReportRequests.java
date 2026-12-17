package com.lostlink.report.dto;

import com.lostlink.report.entity.ReportType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ReportRequests {

    private ReportRequests() {
    }

    public record ReportImageRequest(
            @NotBlank(message = "Image URL is required")
            @Size(max = 500, message = "Image URL must be at most 500 characters")
            String imageUrl,

            @Size(max = 255, message = "Public ID must be at most 255 characters")
            String publicId
    ) {
    }

    public record LocationRequest(
            @NotBlank(message = "Province is required")
            @Size(max = 100, message = "Province must be at most 100 characters")
            String province,

            @Size(max = 100, message = "District must be at most 100 characters")
            String district,

            @Size(max = 255, message = "Address label must be at most 255 characters")
            String addressLabel,

            @DecimalMin(value = "-90.0", message = "Latitude must be >= -90")
            @DecimalMax(value = "90.0", message = "Latitude must be <= 90")
            Double latitude,

            @DecimalMin(value = "-180.0", message = "Longitude must be >= -180")
            @DecimalMax(value = "180.0", message = "Longitude must be <= 180")
            Double longitude
    ) {
    }

    public record SaveReportRequest(
            @NotBlank(message = "Title is required")
            @Size(min = 3, max = 200, message = "Title must be between 3 and 200 characters")
            String title,

            @NotBlank(message = "Description is required")
            @Size(min = 5, max = 5000, message = "Description must be between 5 and 5000 characters")
            String description,

            @NotNull(message = "Report type is required (LOST or FOUND)")
            ReportType reportType,

            @NotNull(message = "Category ID is required")
            UUID categoryId,

            @Size(max = 50, message = "Color must be at most 50 characters")
            String color,

            @NotNull(message = "Event date/time is required")
            Instant eventTime,

            @NotNull(message = "Location is required")
            @Valid
            LocationRequest location,

            @Size(max = 5, message = "At most 5 images are allowed per report")
            @Valid
            List<ReportImageRequest> images
    ) {
    }
}
