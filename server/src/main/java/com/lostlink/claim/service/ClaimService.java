package com.lostlink.claim.service;

import com.lostlink.claim.dto.ClaimRequests.CreateClaimRequest;
import com.lostlink.claim.dto.ClaimResponse;
import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import com.lostlink.claim.repository.ClaimRepository;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.PageResponse;
import com.lostlink.notification.service.NotificationService;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ClaimService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ClaimRepository claimRepository;
    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public ClaimResponse createClaim(UUID claimantId, UUID reportId, CreateClaimRequest request) {
        Report report = reportRepository.findByIdAndDeletedAtIsNull(reportId)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));

        if (report.getStatus() != ReportStatus.OPEN) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Cannot submit a claim for an inactive report");
        }

        if (report.getUser().getId().equals(claimantId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "You cannot submit a claim for your own report");
        }

        boolean hasActiveClaim = claimRepository.existsByReportIdAndClaimantIdAndStatusIn(
                reportId, claimantId, List.of(ClaimStatus.PENDING, ClaimStatus.APPROVED));
        if (hasActiveClaim) {
            throw new AppException(ErrorCode.DUPLICATE_RESOURCE, "You already have an active claim for this report");
        }

        User claimant = userRepository.findById(claimantId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "User not found"));

        Claim claim = new Claim();
        claim.setReport(report);
        claim.setClaimant(claimant);
        claim.setStatus(ClaimStatus.PENDING);
        claim.setVerificationAnswer(request.verificationAnswer().trim());

        Claim saved = claimRepository.save(claim);

        notificationService.createNotification(
                report.getUser(),
                NotificationService.TYPE_CLAIM_CREATED,
                Map.of(
                        "claimId", saved.getId().toString(),
                        "reportId", report.getId().toString(),
                        "reportTitle", report.getTitle(),
                        "claimantName", claimant.getFullName()
                ));

        return ClaimResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ClaimResponse> getMyClaims(UUID claimantId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), MAX_PAGE_SIZE));
        return PageResponse.from(claimRepository.findByClaimantIdOrderByCreatedAtDesc(claimantId, pageable)
                .map(ClaimResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<ClaimResponse> getReceivedClaims(UUID ownerId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), MAX_PAGE_SIZE));
        return PageResponse.from(claimRepository.findByReportUserIdOrderByCreatedAtDesc(ownerId, pageable)
                .map(ClaimResponse::from));
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> getClaimsForReport(UUID reportId, UUID ownerId) {
        Report report = reportRepository.findByIdAndDeletedAtIsNull(reportId)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));

        if (!report.getUser().getId().equals(ownerId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Only the report owner can view claims for this report");
        }

        return claimRepository.findByReportIdOrderByCreatedAtDesc(reportId).stream()
                .map(ClaimResponse::from)
                .toList();
    }

    @Transactional
    public ClaimResponse approveClaim(UUID claimId, UUID ownerId) {
        return updateClaimStatus(claimId, ownerId, ClaimStatus.APPROVED);
    }

    @Transactional
    public ClaimResponse rejectClaim(UUID claimId, UUID ownerId) {
        return updateClaimStatus(claimId, ownerId, ClaimStatus.REJECTED);
    }

    private ClaimResponse updateClaimStatus(UUID claimId, UUID ownerId, ClaimStatus nextStatus) {
        Claim claim = claimRepository.findWithDetailsById(claimId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Claim not found"));

        if (!claim.getReport().getUser().getId().equals(ownerId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Only the report owner can review this claim");
        }

        if (claim.getStatus() != ClaimStatus.PENDING) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Only pending claims can be reviewed");
        }

        claim.setStatus(nextStatus);
        claim.setUpdatedAt(Instant.now());
        Claim saved = claimRepository.save(claim);

        String notificationType = nextStatus == ClaimStatus.APPROVED
                ? NotificationService.TYPE_CLAIM_APPROVED
                : NotificationService.TYPE_CLAIM_REJECTED;

        notificationService.createNotification(
                claim.getClaimant(),
                notificationType,
                Map.of(
                        "claimId", saved.getId().toString(),
                        "reportId", claim.getReport().getId().toString(),
                        "reportTitle", claim.getReport().getTitle(),
                        "ownerName", claim.getReport().getUser().getFullName()
                ));

        return ClaimResponse.from(saved);
    }
}
