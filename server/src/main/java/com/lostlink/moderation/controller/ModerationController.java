package com.lostlink.moderation.controller;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.ApiResponse;
import com.lostlink.common.response.PageResponse;
import com.lostlink.common.security.UserPrincipal;
import com.lostlink.moderation.dto.ModerationRequests.CreateModerationRequest;
import com.lostlink.moderation.dto.ModerationResponse;
import com.lostlink.moderation.entity.ModerationStatus;
import com.lostlink.moderation.service.ModerationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ModerationController {

    private final ModerationService moderationService;

    @PostMapping("/reports/{reportId}/moderation")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ModerationResponse> reportPost(
            @PathVariable UUID reportId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateModerationRequest request) {
        return ApiResponse.ok(
                "Report submitted for review",
                moderationService.createReport(requireUserId(principal), reportId, request));
    }

    @GetMapping("/moderation/my")
    public ApiResponse<PageResponse<ModerationResponse>> getMyModerationReports(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(moderationService.getMyReports(requireUserId(principal), page, size));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/moderation")
    public ApiResponse<PageResponse<ModerationResponse>> listForAdmin(
            @RequestParam(required = false) ModerationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(moderationService.getAllForAdmin(status, page, size));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/moderation/{id}")
    public ApiResponse<ModerationResponse> getByIdForAdmin(@PathVariable UUID id) {
        return ApiResponse.ok(moderationService.getByIdForAdmin(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/moderation/{id}/review")
    public ApiResponse<ModerationResponse> markReviewed(@PathVariable UUID id) {
        return ApiResponse.ok("Marked as reviewed", moderationService.markReviewed(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/moderation/{id}/hide-report")
    public ApiResponse<ModerationResponse> hideTargetReport(@PathVariable UUID id) {
        return ApiResponse.ok("Target post hidden and report resolved", moderationService.hideTargetReport(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/moderation/{id}/restore-report")
    public ApiResponse<ModerationResponse> restoreTargetReport(@PathVariable UUID id) {
        return ApiResponse.ok("Target post restored", moderationService.restoreTargetReport(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/moderation/{id}/reject")
    public ApiResponse<ModerationResponse> rejectModerationReport(@PathVariable UUID id) {
        return ApiResponse.ok("Moderation report rejected", moderationService.rejectModerationReport(id));
    }

    private UUID requireUserId(UserPrincipal principal) {
        if (principal == null) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        return principal.userId();
    }
}
