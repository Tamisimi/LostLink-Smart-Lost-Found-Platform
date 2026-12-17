package com.lostlink.claim.controller;

import com.lostlink.claim.dto.ClaimRequests.CreateClaimRequest;
import com.lostlink.claim.dto.ClaimResponse;
import com.lostlink.claim.service.ClaimService;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.ApiResponse;
import com.lostlink.common.response.PageResponse;
import com.lostlink.common.security.UserPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ClaimController {

    private final ClaimService claimService;

    @PostMapping("/reports/{reportId}/claims")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ClaimResponse> createClaim(
            @PathVariable UUID reportId,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateClaimRequest request) {
        return ApiResponse.ok(
                "Claim submitted successfully",
                claimService.createClaim(requireUserId(principal), reportId, request));
    }

    @GetMapping("/reports/{reportId}/claims")
    public ApiResponse<List<ClaimResponse>> getClaimsForReport(
            @PathVariable UUID reportId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(claimService.getClaimsForReport(reportId, requireUserId(principal)));
    }

    @GetMapping("/claims/my")
    public ApiResponse<PageResponse<ClaimResponse>> getMyClaims(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(claimService.getMyClaims(requireUserId(principal), page, size));
    }

    @GetMapping("/claims/received")
    public ApiResponse<PageResponse<ClaimResponse>> getReceivedClaims(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(claimService.getReceivedClaims(requireUserId(principal), page, size));
    }

    @PatchMapping("/claims/{id}/approve")
    public ApiResponse<ClaimResponse> approveClaim(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(
                "Claim approved",
                claimService.approveClaim(id, requireUserId(principal)));
    }

    @PatchMapping("/claims/{id}/reject")
    public ApiResponse<ClaimResponse> rejectClaim(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(
                "Claim rejected",
                claimService.rejectClaim(id, requireUserId(principal)));
    }

    private UUID requireUserId(UserPrincipal principal) {
        if (principal == null) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        return principal.userId();
    }
}
