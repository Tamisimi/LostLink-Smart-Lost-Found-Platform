package com.lostlink.conversation.dto;

import com.lostlink.conversation.entity.Message;

import java.time.Instant;
import java.util.UUID;

public record MessageResponse(
        UUID id,
        UUID conversationId,
        UUID senderId,
        String senderName,
        String content,
        boolean read,
        Instant readAt,
        Instant createdAt
) {
    public static MessageResponse from(Message message) {
        return new MessageResponse(
                message.getId(),
                message.getConversation().getId(),
                message.getSender().getId(),
                message.getSender().getFullName(),
                message.getContent(),
                message.getReadAt() != null,
                message.getReadAt(),
                message.getCreatedAt()
        );
    }
}
