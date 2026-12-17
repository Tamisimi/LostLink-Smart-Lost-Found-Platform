package com.lostlink.claim.repository;

import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ClaimRepository extends JpaRepository<Claim, UUID> {

    boolean existsByReportIdAndClaimantIdAndStatusIn(
            UUID reportId, UUID claimantId, Collection<ClaimStatus> statuses);

    @EntityGraph(attributePaths = {"report", "report.user", "claimant"})
    Optional<Claim> findWithDetailsById(UUID id);

    @EntityGraph(attributePaths = {"report", "report.user", "claimant"})
    List<Claim> findByReportIdOrderByCreatedAtDesc(UUID reportId);

    @EntityGraph(attributePaths = {"report", "report.user", "claimant"})
    Page<Claim> findByClaimantIdOrderByCreatedAtDesc(UUID claimantId, Pageable pageable);

    @EntityGraph(attributePaths = {"report", "report.user", "claimant"})
    Page<Claim> findByReportUserIdOrderByCreatedAtDesc(UUID ownerId, Pageable pageable);
}
