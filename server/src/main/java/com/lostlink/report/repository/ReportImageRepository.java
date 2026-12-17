package com.lostlink.report.repository;

import com.lostlink.report.entity.ReportImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ReportImageRepository extends JpaRepository<ReportImage, UUID> {

    List<ReportImage> findByReportIdOrderByDisplayOrderAsc(UUID reportId);

    List<ReportImage> findByReportIdInOrderByDisplayOrderAsc(Collection<UUID> reportIds);

    void deleteByReportId(UUID reportId);
}
