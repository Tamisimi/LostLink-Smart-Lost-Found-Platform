package com.lostlink.conversation.dto;

import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import com.lostlink.conversation.entity.Conversation;
import com.lostlink.conversation.entity.Message;
import com.lostlink.report.entity.ReportType;
import com.lostlink.user.entity.User;

import java.time.Instant;
import java.util.UUID;

public record ConversationResponse(
        UUID id,
        UUID claimId,
        ClaimStatus claimStatus,
        UUID reportId,
        String reportTitle,
        ReportType reportType,
        ParticipantSummary otherUser,
        LastMessageSummary lastMessage,
        long unreadCount,
        Instant createdAt
) {
    public record ParticipantSummary(UUID id, String fullName) {
    }

    public record LastMessageSummary(
            UUID id,
            UUID senderId,
            String content,
            Instant createdAt
    ) {
        public static LastMessageSummary from(Message msg) {
            if (msg == null) {
                return null;
            }
            return new LastMessageSummary(msg.getId(), msg.getSender().getId(), msg.getContent(), msg.getCreatedAt());
        }
    }

    public static ConversationResponse from(
            Conversation conversation,
            UUID currentUserId,
            Message lastMessage,
            long unreadCount) {
        Claim claim = conversation.getClaim();
        User owner = claim.getReport().getUser();
        User claimant = claim.getClaimant();
        User other = owner.getId().equals(currentUserId) ? claimant : owner;

        return new ConversationResponse(
                conversation.getId(),
                claim.getId(),
                claim.getStatus(),
                claim.getReport().getId(),
                claim.getReport().getTitle(),
                claim.getReport().getReportType(),
                new ParticipantSummary(other.getId(), other.getFullName()),
                LastMessageSummary.from(lastMessage),
                unreadCount,
                conversation.getCreatedAt()
        );
    }
}
