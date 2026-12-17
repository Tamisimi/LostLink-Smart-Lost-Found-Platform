package com.lostlink.claim;

import com.lostlink.claim.dto.ClaimRequests.CreateClaimRequest;
import com.lostlink.claim.dto.ClaimResponse;
import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import com.lostlink.claim.repository.ClaimRepository;
import com.lostlink.claim.service.ClaimService;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.notification.service.NotificationService;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClaimServiceTest {

    @Mock
    private ClaimRepository claimRepository;

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ClaimService claimService;

    private UUID ownerId;
    private UUID claimantId;
    private UUID reportId;
    private UUID claimId;
    private User owner;
    private User claimant;
    private Report report;
    private Claim claim;

    @BeforeEach
    void setUp() {
        ownerId = UUID.randomUUID();
        claimantId = UUID.randomUUID();
        reportId = UUID.randomUUID();
        claimId = UUID.randomUUID();

        owner = new User();
        owner.setId(ownerId);
        owner.setFullName("Owner User");

        claimant = new User();
        claimant.setId(claimantId);
        claimant.setFullName("Claimant User");

        report = new Report();
        report.setId(reportId);
        report.setUser(owner);
        report.setTitle("Found Black Wallet");
        report.setReportType(ReportType.FOUND);
        report.setStatus(ReportStatus.OPEN);

        claim = new Claim();
        claim.setId(claimId);
        claim.setReport(report);
        claim.setClaimant(claimant);
        claim.setStatus(ClaimStatus.PENDING);
        claim.setVerificationAnswer("It has my student ID inside");
    }

    @Test
    void createClaim_succeedsForOtherUser() {
        when(reportRepository.findByIdAndDeletedAtIsNull(reportId)).thenReturn(Optional.of(report));
        when(claimRepository.existsByReportIdAndClaimantIdAndStatusIn(any(), any(), any())).thenReturn(false);
        when(userRepository.findById(claimantId)).thenReturn(Optional.of(claimant));
        when(claimRepository.save(any(Claim.class))).thenAnswer(inv -> {
            Claim c = inv.getArgument(0);
            c.setId(UUID.randomUUID());
            return c;
        });

        ClaimResponse response = claimService.createClaim(
                claimantId, reportId, new CreateClaimRequest("It has my student ID inside"));

        assertThat(response.status()).isEqualTo(ClaimStatus.PENDING);
        assertThat(response.claimant().id()).isEqualTo(claimantId);
        verify(notificationService).createNotification(eq(owner), eq(NotificationService.TYPE_CLAIM_CREATED), any());
    }

    @Test
    void createClaim_byReportOwner_throwsForbidden() {
        when(reportRepository.findByIdAndDeletedAtIsNull(reportId)).thenReturn(Optional.of(report));

        assertThatThrownBy(() -> claimService.createClaim(
                ownerId, reportId, new CreateClaimRequest("My own report")))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void createClaim_whenActiveClaimExists_throwsDuplicate() {
        when(reportRepository.findByIdAndDeletedAtIsNull(reportId)).thenReturn(Optional.of(report));
        when(claimRepository.existsByReportIdAndClaimantIdAndStatusIn(any(), any(), any())).thenReturn(true);

        assertThatThrownBy(() -> claimService.createClaim(
                claimantId, reportId, new CreateClaimRequest("Duplicate claim")))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.DUPLICATE_RESOURCE);
    }

    @Test
    void approveClaim_byOwner_updatesStatusToApproved() {
        when(claimRepository.findWithDetailsById(claimId)).thenReturn(Optional.of(claim));
        when(claimRepository.save(any(Claim.class))).thenAnswer(inv -> inv.getArgument(0));

        ClaimResponse response = claimService.approveClaim(claimId, ownerId);

        assertThat(response.status()).isEqualTo(ClaimStatus.APPROVED);
        verify(notificationService).createNotification(eq(claimant), eq(NotificationService.TYPE_CLAIM_APPROVED), any());
    }

    @Test
    void rejectClaim_byNonOwner_throwsForbidden() {
        when(claimRepository.findWithDetailsById(claimId)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> claimService.rejectClaim(claimId, claimantId))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }
}
