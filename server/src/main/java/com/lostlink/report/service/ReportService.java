package com.lostlink.report.service;

import com.lostlink.category.entity.Category;
import com.lostlink.category.repository.CategoryRepository;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.PageResponse;
import com.lostlink.location.entity.Location;
import com.lostlink.location.repository.LocationRepository;
import com.lostlink.report.dto.ReportRequests.LocationRequest;
import com.lostlink.report.dto.ReportRequests.ReportImageRequest;
import com.lostlink.report.dto.ReportRequests.SaveReportRequest;
import com.lostlink.report.dto.ReportResponse;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportImage;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;
import com.lostlink.report.repository.ReportImageRepository;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ReportRepository reportRepository;
    private final ReportImageRepository reportImageRepository;
    private final CategoryRepository categoryRepository;
    private final LocationRepository locationRepository;
    private final UserRepository userRepository;

    @Transactional
    public ReportResponse createReport(UUID userId, SaveReportRequest request) {
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "User not found"));

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));

        Location location = locationRepository.save(buildLocation(new Location(), request.location()));

        Report report = new Report();
        report.setUser(author);
        report.setCategory(category);
        report.setLocation(location);
        report.setStatus(ReportStatus.OPEN);
        report.setPublishedAt(Instant.now());
        applyReportFields(report, request);

        Report saved = reportRepository.save(report);
        List<ReportImage> savedImages = saveReportImages(saved, request.images());
        return ReportResponse.from(saved, savedImages);
    }

    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getReports(
            ReportType type, UUID categoryId, String location, String keyword, int page, int size) {
        Pageable pageable = buildPageable(page, size);
        String cleanLocation = (location == null || location.isBlank()) ? "" : location.trim();
        String cleanKeyword = (keyword == null || keyword.isBlank()) ? "" : keyword.trim();

        Page<Report> result = reportRepository.searchPublicReports(
                ReportStatus.OPEN, type, categoryId, cleanLocation, cleanKeyword, pageable);
        return toPageResponseWithImages(result);
    }

    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> getMyReports(UUID userId, int page, int size) {
        Pageable pageable = buildPageable(page, size);
        Page<Report> result = reportRepository.findByUserIdAndDeletedAtIsNull(userId, pageable);
        return toPageResponseWithImages(result);
    }

    @Transactional(readOnly = true)
    public ReportResponse getReportById(UUID id) {
        Report report = reportRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));
        List<ReportImage> images = reportImageRepository.findByReportIdOrderByDisplayOrderAsc(id);
        return ReportResponse.from(report, images);
    }

    @Transactional
    public ReportResponse updateReport(UUID reportId, UUID currentUserId, SaveReportRequest request) {
        Report report = reportRepository.findByIdAndDeletedAtIsNull(reportId)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));

        verifyOwnership(report, currentUserId);

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
        report.setCategory(category);

        Location targetLocation = report.getLocation() != null ? report.getLocation() : new Location();
        report.setLocation(locationRepository.save(buildLocation(targetLocation, request.location())));

        applyReportFields(report, request);
        report.setUpdatedAt(Instant.now());

        Report saved = reportRepository.save(report);
        List<ReportImage> images;
        if (request.images() != null) {
            reportImageRepository.deleteByReportId(saved.getId());
            images = saveReportImages(saved, request.images());
        } else {
            images = reportImageRepository.findByReportIdOrderByDisplayOrderAsc(saved.getId());
        }
        return ReportResponse.from(saved, images);
    }

    @Transactional
    public void deleteReport(UUID reportId, UUID currentUserId) {
        Report report = reportRepository.findByIdAndDeletedAtIsNull(reportId)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));

        verifyOwnership(report, currentUserId);

        Instant now = Instant.now();
        report.setStatus(ReportStatus.DELETED);
        report.setDeletedAt(now);
        report.setUpdatedAt(now);
        reportRepository.save(report);
    }

    private Pageable buildPageable(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        return PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    private PageResponse<ReportResponse> toPageResponseWithImages(Page<Report> pageData) {
        List<UUID> reportIds = pageData.getContent().stream().map(Report::getId).toList();
        Map<UUID, List<ReportImage>> imagesByReportId = reportIds.isEmpty()
                ? Map.of()
                : reportImageRepository.findByReportIdInOrderByDisplayOrderAsc(reportIds).stream()
                        .collect(Collectors.groupingBy(img -> img.getReport().getId()));

        Page<ReportResponse> mapped = pageData.map(
                r -> ReportResponse.from(r, imagesByReportId.getOrDefault(r.getId(), List.of())));
        return PageResponse.from(mapped);
    }

    private List<ReportImage> saveReportImages(Report report, List<ReportImageRequest> imageRequests) {
        if (imageRequests == null || imageRequests.isEmpty()) {
            return List.of();
        }
        List<ReportImage> entities = new ArrayList<>();
        for (int i = 0; i < imageRequests.size(); i++) {
            ReportImageRequest req = imageRequests.get(i);
            ReportImage img = new ReportImage();
            img.setReport(report);
            img.setImageUrl(req.imageUrl().trim());
            img.setPublicId(req.publicId() != null && !req.publicId().isBlank() ? req.publicId().trim() : null);
            img.setDisplayOrder(i);
            entities.add(img);
        }
        return reportImageRepository.saveAll(entities);
    }

    private void verifyOwnership(Report report, UUID currentUserId) {
        if (!report.getUser().getId().equals(currentUserId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "You can only modify your own reports");
        }
    }

    private void applyReportFields(Report report, SaveReportRequest request) {
        report.setTitle(request.title().trim());
        report.setDescription(request.description().trim());
        report.setReportType(request.reportType());
        report.setColor(request.color() != null ? request.color().trim() : null);
        report.setEventTime(request.eventTime());
    }

    private Location buildLocation(Location location, LocationRequest req) {
        location.setProvince(req.province().trim());
        location.setDistrict(req.district() != null ? req.district().trim() : null);
        location.setAddressLabel(req.addressLabel() != null ? req.addressLabel().trim() : null);
        location.setLatitude(req.latitude());
        location.setLongitude(req.longitude());
        return location;
    }
}
