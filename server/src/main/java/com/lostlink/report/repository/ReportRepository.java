package com.lostlink.report.repository;

import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    @EntityGraph(attributePaths = {"user", "category", "location"})
    @Query("""
            SELECT r FROM Report r
            WHERE r.deletedAt IS NULL
              AND r.status = :status
              AND (:type IS NULL OR r.reportType = :type)
              AND (:categoryId IS NULL OR r.category.id = :categoryId)
              AND (:location = ''
                   OR LOWER(r.location.province) LIKE LOWER(CONCAT('%', :location, '%'))
                   OR (r.location.district IS NOT NULL AND LOWER(r.location.district) LIKE LOWER(CONCAT('%', :location, '%'))))
              AND (:keyword = ''
                   OR LOWER(r.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(r.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Report> searchPublicReports(
            @Param("status") ReportStatus status,
            @Param("type") ReportType type,
            @Param("categoryId") UUID categoryId,
            @Param("location") String location,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"user", "category", "location"})
    Page<Report> findByUserIdAndDeletedAtIsNull(UUID userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "category", "location"})
    Optional<Report> findByIdAndDeletedAtIsNull(UUID id);

    @EntityGraph(attributePaths = {"user", "category", "location"})
    List<Report> findTop50ByStatusAndReportTypeAndDeletedAtIsNullOrderByCreatedAtDesc(
            ReportStatus status, ReportType reportType);
}
