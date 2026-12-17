package com.lostlink.moderation;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.moderation.dto.ModerationRequests.CreateModerationRequest;
import com.lostlink.moderation.dto.ModerationResponse;
import com.lostlink.moderation.entity.ModerationReason;
import com.lostlink.moderation.entity.ModerationReport;
import com.lostlink.moderation.entity.ModerationStatus;
import com.lostlink.moderation.repository.ModerationReportRepository;
import com.lostlink.moderation.service.ModerationService;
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
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ModerationServiceTest {

    @Mock
    private ModerationReportRepository moderationReportRepository;

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ModerationService moderationService;

    private UUID ownerId;
    private UUID reporterId;
    private UUID targetReportId;
    private UUID modId;
    private User owner;
    private User reporter;
    private Report targetReport;
    private ModerationReport modReport;

    @BeforeEach
    void setUp() {
        ownerId = UUID.randomUUID();
        reporterId = UUID.randomUUID();
        targetReportId = UUID.randomUUID();
        modId = UUID.randomUUID();

        owner = new User();
        owner.setId(ownerId);
        owner.setFullName("Post Owner");
        owner.setEmail("owner@example.com");

        reporter = new User();
        reporter.setId(reporterId);
        reporter.setFullName("Reporter User");
        reporter.setEmail("reporter@example.com");

        targetReport = new Report();
        targetReport.setId(targetReportId);
        targetReport.setUser(owner);
        targetReport.setTitle("Suspicious Post");
        targetReport.setReportType(ReportType.FOUND);
        targetReport.setStatus(ReportStatus.OPEN);

        modReport = new ModerationReport();
        modReport.setId(modId);
        modReport.setReporter(reporter);
        modReport.setTargetReport(targetReport);
        modReport.setReason(ModerationReason.SPAM);
        modReport.setStatus(ModerationStatus.PENDING);
    }

    @Test
    void createReport_succeedsForOtherUser() {
        when(reportRepository.findByIdAndDeletedAtIsNull(targetReportId)).thenReturn(Optional.of(targetReport));
        when(moderationReportRepository.existsByReporterIdAndTargetReportIdAndStatus(
                reporterId, targetReportId, ModerationStatus.PENDING)).thenReturn(false);
        when(userRepository.findById(reporterId)).thenReturn(Optional.of(reporter));
        when(moderationReportRepository.save(any(ModerationReport.class))).thenAnswer(inv -> {
            ModerationReport m = inv.getArgument(0);
            m.setId(modId);
            return m;
        });

        ModerationResponse res = moderationService.createReport(
                reporterId, targetReportId, new CreateModerationRequest(ModerationReason.FRAUD, "Fake item"));

        assertThat(res.status()).isEqualTo(ModerationStatus.PENDING);
        assertThat(res.reason()).isEqualTo(ModerationReason.FRAUD);
    }

    @Test
    void createReport_onOwnPost_throwsForbidden() {
        when(reportRepository.findByIdAndDeletedAtIsNull(targetReportId)).thenReturn(Optional.of(targetReport));

        assertThatThrownBy(() -> moderationService.createReport(
                ownerId, targetReportId, new CreateModerationRequest(ModerationReason.SPAM, null)))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void createReport_duplicatePending_throwsDuplicate() {
        when(reportRepository.findByIdAndDeletedAtIsNull(targetReportId)).thenReturn(Optional.of(targetReport));
        when(moderationReportRepository.existsByReporterIdAndTargetReportIdAndStatus(
                reporterId, targetReportId, ModerationStatus.PENDING)).thenReturn(true);

        assertThatThrownBy(() -> moderationService.createReport(
                reporterId, targetReportId, new CreateModerationRequest(ModerationReason.SPAM, null)))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.DUPLICATE_RESOURCE);
    }

    @Test
    void hideTargetReport_setsReportHiddenAndModResolved() {
        when(moderationReportRepository.findWithDetailsById(modId)).thenReturn(Optional.of(modReport));
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> inv.getArgument(0));
        when(moderationReportRepository.save(any(ModerationReport.class))).thenAnswer(inv -> inv.getArgument(0));

        ModerationResponse res = moderationService.hideTargetReport(modId);

        assertThat(res.status()).isEqualTo(ModerationStatus.RESOLVED);
        assertThat(targetReport.getStatus()).isEqualTo(ReportStatus.HIDDEN);
        verify(reportRepository).save(targetReport);
    }

    @Test
    void restoreTargetReport_setsReportOpenAndModReviewed() {
        targetReport.setStatus(ReportStatus.HIDDEN);
        modReport.setStatus(ModerationStatus.RESOLVED);

        when(moderationReportRepository.findWithDetailsById(modId)).thenReturn(Optional.of(modReport));
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> inv.getArgument(0));
        when(moderationReportRepository.save(any(ModerationReport.class))).thenAnswer(inv -> inv.getArgument(0));

        ModerationResponse res = moderationService.restoreTargetReport(modId);

        assertThat(res.status()).isEqualTo(ModerationStatus.REVIEWED);
        assertThat(targetReport.getStatus()).isEqualTo(ReportStatus.OPEN);
    }

    @Test
    void rejectModerationReport_setsStatusRejected() {
        when(moderationReportRepository.findWithDetailsById(modId)).thenReturn(Optional.of(modReport));
        when(moderationReportRepository.save(any(ModerationReport.class))).thenAnswer(inv -> inv.getArgument(0));

        ModerationResponse res = moderationService.rejectModerationReport(modId);

        assertThat(res.status()).isEqualTo(ModerationStatus.REJECTED);
        assertThat(res.resolvedAt()).isNotNull();
    }
}
