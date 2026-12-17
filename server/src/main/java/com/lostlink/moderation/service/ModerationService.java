package com.lostlink.moderation.service;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.PageResponse;
import com.lostlink.moderation.dto.ModerationRequests.CreateModerationRequest;
import com.lostlink.moderation.dto.ModerationResponse;
import com.lostlink.moderation.entity.ModerationReport;
import com.lostlink.moderation.entity.ModerationStatus;
import com.lostlink.moderation.repository.ModerationReportRepository;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ModerationService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ModerationReportRepository moderationReportRepository;
    private final ReportRepository reportRepository;
    private final UserRepository userRepository;

    @Transactional
    public ModerationResponse createReport(UUID reporterId, UUID targetReportId, CreateModerationRequest request) {
        Report targetReport = reportRepository.findByIdAndDeletedAtIsNull(targetReportId)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));

        if (targetReport.getUser().getId().equals(reporterId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "You cannot report your own post");
        }

        boolean alreadyPending = moderationReportRepository.existsByReporterIdAndTargetReportIdAndStatus(
                reporterId, targetReportId, ModerationStatus.PENDING);
        if (alreadyPending) {
            throw new AppException(ErrorCode.DUPLICATE_RESOURCE, "You have already reported this post");
        }

        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "User not found"));

        ModerationReport mod = new ModerationReport();
        mod.setReporter(reporter);
        mod.setTargetReport(targetReport);
        mod.setReason(request.reason());
        mod.setDetails(request.details() != null && !request.details().isBlank() ? request.details().trim() : null);
        mod.setStatus(ModerationStatus.PENDING);

        ModerationReport saved = moderationReportRepository.save(mod);
        return ModerationResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ModerationResponse> getMyReports(UUID reporterId, int page, int size) {
        Pageable pageable = buildPageable(page, size);
        return PageResponse.from(
                moderationReportRepository.findByReporterIdOrderByCreatedAtDesc(reporterId, pageable)
                        .map(ModerationResponse::from));
    }

    @Transactional(readOnly = true)
    public PageResponse<ModerationResponse> getAllForAdmin(ModerationStatus status, int page, int size) {
        Pageable pageable = buildPageable(page, size);
        Page<ModerationReport> result = (status == null)
                ? moderationReportRepository.findAllByOrderByCreatedAtDesc(pageable)
                : moderationReportRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        return PageResponse.from(result.map(ModerationResponse::from));
    }

    @Transactional(readOnly = true)
    public ModerationResponse getByIdForAdmin(UUID id) {
        ModerationReport mod = findWithDetailsOrThrow(id);
        return ModerationResponse.from(mod);
    }

    @Transactional
    public ModerationResponse markReviewed(UUID id) {
        ModerationReport mod = findWithDetailsOrThrow(id);
        mod.setStatus(ModerationStatus.REVIEWED);
        return ModerationResponse.from(moderationReportRepository.save(mod));
    }

    @Transactional
    public ModerationResponse hideTargetReport(UUID id) {
        ModerationReport mod = findWithDetailsOrThrow(id);
        Report target = mod.getTargetReport();
        Instant now = Instant.now();

        target.setStatus(ReportStatus.HIDDEN);
        target.setUpdatedAt(now);
        reportRepository.save(target);

        mod.setStatus(ModerationStatus.RESOLVED);
        mod.setResolvedAt(now);
        return ModerationResponse.from(moderationReportRepository.save(mod));
    }

    @Transactional
    public ModerationResponse restoreTargetReport(UUID id) {
        ModerationReport mod = findWithDetailsOrThrow(id);
        Report target = mod.getTargetReport();
        Instant now = Instant.now();

        if (target.getDeletedAt() == null) {
            target.setStatus(ReportStatus.OPEN);
            target.setUpdatedAt(now);
            reportRepository.save(target);
        }

        mod.setStatus(ModerationStatus.REVIEWED);
        mod.setResolvedAt(null);
        return ModerationResponse.from(moderationReportRepository.save(mod));
    }

    @Transactional
    public ModerationResponse rejectModerationReport(UUID id) {
        ModerationReport mod = findWithDetailsOrThrow(id);
        mod.setStatus(ModerationStatus.REJECTED);
        mod.setResolvedAt(Instant.now());
        return ModerationResponse.from(moderationReportRepository.save(mod));
    }

    private ModerationReport findWithDetailsOrThrow(UUID id) {
        return moderationReportRepository.findWithDetailsById(id)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Moderation report not found"));
    }

    private Pageable buildPageable(int page, int size) {
        return PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), MAX_PAGE_SIZE));
    }
}
