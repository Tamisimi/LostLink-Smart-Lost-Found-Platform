package com.lostlink.report.controller;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.ApiResponse;
import com.lostlink.common.response.PageResponse;
import com.lostlink.common.security.UserPrincipal;
import com.lostlink.report.dto.ReportRequests.SaveReportRequest;
import com.lostlink.report.dto.ReportResponse;
import com.lostlink.report.entity.ReportType;
import com.lostlink.report.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ReportResponse> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SaveReportRequest request) {
        UUID userId = requireUserId(principal);
        return ApiResponse.ok("Report created successfully", reportService.createReport(userId, request));
    }

    @GetMapping
    public ApiResponse<PageResponse<ReportResponse>> list(
            @RequestParam(required = false) ReportType type,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(reportService.getReports(type, categoryId, location, keyword, page, size));
    }

    @GetMapping("/my")
    public ApiResponse<PageResponse<ReportResponse>> listMine(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        UUID userId = requireUserId(principal);
        return ApiResponse.ok(reportService.getMyReports(userId, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<ReportResponse> getById(@PathVariable UUID id) {
        return ApiResponse.ok(reportService.getReportById(id));
    }

    @PutMapping("/{id}")
    public ApiResponse<ReportResponse> update(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SaveReportRequest request) {
        UUID userId = requireUserId(principal);
        return ApiResponse.ok("Report updated successfully", reportService.updateReport(id, userId, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        UUID userId = requireUserId(principal);
        reportService.deleteReport(id, userId);
        return ApiResponse.ok("Report deleted successfully", null);
    }

    private UUID requireUserId(UserPrincipal principal) {
        if (principal == null) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        return principal.userId();
    }
}
