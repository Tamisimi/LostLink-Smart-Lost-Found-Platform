package com.lostlink.conversation.repository;

import com.lostlink.conversation.entity.Conversation;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    @EntityGraph(attributePaths = {"claim", "claim.report", "claim.report.user", "claim.claimant"})
    Optional<Conversation> findByClaimId(UUID claimId);

    @EntityGraph(attributePaths = {"claim", "claim.report", "claim.report.user", "claim.claimant"})
    @Query("""
            SELECT c FROM Conversation c
            JOIN ConversationMember cm ON cm.conversation.id = c.id
            WHERE cm.user.id = :userId
            ORDER BY c.createdAt DESC
            """)
    List<Conversation> findByMemberUserId(@Param("userId") UUID userId);

    @EntityGraph(attributePaths = {"claim", "claim.report", "claim.report.user", "claim.claimant"})
    Optional<Conversation> findWithDetailsById(UUID id);
}
