package com.lostlink.report;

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
import com.lostlink.report.service.ReportService;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private ReportImageRepository reportImageRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private LocationRepository locationRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReportService reportService;

    private UUID ownerId;
    private UUID otherUserId;
    private UUID categoryId;
    private UUID reportId;
    private User owner;
    private Category category;
    private Location location;
    private Report report;

    @BeforeEach
    void setUp() {
        ownerId = UUID.randomUUID();
        otherUserId = UUID.randomUUID();
        categoryId = UUID.randomUUID();
        reportId = UUID.randomUUID();

        owner = new User();
        owner.setId(ownerId);
        owner.setFullName("Nguyen Van A");
        owner.setEmail("a@example.com");

        category = new Category();
        category.setId(categoryId);
        category.setName("Electronics");
        category.setSlug("electronics");

        location = new Location();
        location.setId(UUID.randomUUID());
        location.setProvince("Ho Chi Minh");
        location.setDistrict("District 1");
        location.setAddressLabel("Ben Thanh Market");
        location.setLatitude(10.7725);
        location.setLongitude(106.6980);

        report = new Report();
        report.setId(reportId);
        report.setUser(owner);
        report.setCategory(category);
        report.setLocation(location);
        report.setTitle("Lost iPhone 15");
        report.setDescription("Black iPhone 15 lost near Ben Thanh Market");
        report.setReportType(ReportType.LOST);
        report.setStatus(ReportStatus.OPEN);
        report.setColor("Black");
        report.setEventTime(Instant.now());
    }

    @Test
    void createReport_createsOpenReportWithOptionalImages() {
        SaveReportRequest request = new SaveReportRequest(
                "Lost Wallet",
                "Brown leather wallet lost at library",
                ReportType.LOST,
                categoryId,
                "Brown",
                Instant.now(),
                new LocationRequest("Ha Noi", "Cau Giay", "Library", null, null),
                List.of(new ReportImageRequest("https://res.cloudinary.com/demo/image/upload/sample.jpg", "sample"))
        );

        when(userRepository.findById(ownerId)).thenReturn(Optional.of(owner));
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(locationRepository.save(any(Location.class))).thenAnswer(inv -> {
            Location loc = inv.getArgument(0);
            loc.setId(UUID.randomUUID());
            return loc;
        });
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> {
            Report r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });
        when(reportImageRepository.saveAll(any())).thenAnswer(inv -> {
            List<ReportImage> imgs = inv.getArgument(0);
            imgs.forEach(img -> img.setId(UUID.randomUUID()));
            return imgs;
        });

        ReportResponse response = reportService.createReport(ownerId, request);

        assertThat(response.title()).isEqualTo("Lost Wallet");
        assertThat(response.reportType()).isEqualTo(ReportType.LOST);
        assertThat(response.status()).isEqualTo(ReportStatus.OPEN);
        assertThat(response.location().province()).isEqualTo("Ha Noi");
        assertThat(response.images()).hasSize(1);
    }

    @Test
    void getReports_filtersByTypeCategoryLocationAndKeyword() {
        Page<Report> page = new PageImpl<>(List.of(report));
        when(reportRepository.searchPublicReports(
                eq(ReportStatus.OPEN), eq(ReportType.LOST), eq(categoryId), eq("Ho Chi Minh"), eq("iPhone"), any(Pageable.class)))
                .thenReturn(page);
        when(reportImageRepository.findByReportIdInOrderByDisplayOrderAsc(anyCollection())).thenReturn(List.of());

        PageResponse<ReportResponse> result = reportService.getReports(
                ReportType.LOST, categoryId, "  Ho Chi Minh  ", "  iPhone  ", 0, 10);

        assertThat(result.items()).hasSize(1);
        assertThat(result.items().getFirst().title()).isEqualTo("Lost iPhone 15");
    }

    @Test
    void getReports_blankKeywordAndLocationPassesEmptyString() {
        Page<Report> page = new PageImpl<>(List.of(report));
        when(reportRepository.searchPublicReports(
                eq(ReportStatus.OPEN), isNull(), isNull(), eq(""), eq(""), any(Pageable.class)))
                .thenReturn(page);
        when(reportImageRepository.findByReportIdInOrderByDisplayOrderAsc(anyCollection())).thenReturn(List.of());

        PageResponse<ReportResponse> result = reportService.getReports(null, null, "   ", "   ", 0, 10);

        assertThat(result.items()).hasSize(1);
    }

    @Test
    void updateReport_byNonOwner_throwsForbidden() {
        SaveReportRequest request = new SaveReportRequest(
                "Updated Title",
                "Updated Description",
                ReportType.FOUND,
                categoryId,
                null,
                Instant.now(),
                new LocationRequest("Ho Chi Minh", null, null, null, null),
                null
        );

        when(reportRepository.findByIdAndDeletedAtIsNull(reportId)).thenReturn(Optional.of(report));

        assertThatThrownBy(() -> reportService.updateReport(reportId, otherUserId, request))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void deleteReport_byOwner_marksDeleted() {
        when(reportRepository.findByIdAndDeletedAtIsNull(reportId)).thenReturn(Optional.of(report));

        reportService.deleteReport(reportId, ownerId);

        assertThat(report.getStatus()).isEqualTo(ReportStatus.DELETED);
        assertThat(report.getDeletedAt()).isNotNull();
        verify(reportRepository).save(report);
    }

    @Test
    void deleteReport_byNonOwner_throwsForbidden() {
        when(reportRepository.findByIdAndDeletedAtIsNull(reportId)).thenReturn(Optional.of(report));

        assertThatThrownBy(() -> reportService.deleteReport(reportId, otherUserId))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }
}
