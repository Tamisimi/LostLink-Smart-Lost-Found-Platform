package com.lostlink.moderation.repository;

import com.lostlink.moderation.entity.ModerationReport;
import com.lostlink.moderation.entity.ModerationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ModerationReportRepository extends JpaRepository<ModerationReport, UUID> {

    boolean existsByReporterIdAndTargetReportIdAndStatus(
            UUID reporterId, UUID targetReportId, ModerationStatus status);

    @EntityGraph(attributePaths = {"reporter", "targetReport", "targetReport.user"})
    Optional<ModerationReport> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"reporter", "targetReport", "targetReport.user"})
    Page<ModerationReport> findByReporterIdOrderByCreatedAtDesc(UUID reporterId, Pageable pageable);

    @EntityGraph(attributePaths = {"reporter", "targetReport", "targetReport.user"})
    Page<ModerationReport> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"reporter", "targetReport", "targetReport.user"})
    Page<ModerationReport> findByStatusOrderByCreatedAtDesc(ModerationStatus status, Pageable pageable);
}
