package com.lostlink.conversation.repository;

import com.lostlink.conversation.entity.ConversationMember;
import com.lostlink.conversation.entity.ConversationMemberId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ConversationMemberRepository extends JpaRepository<ConversationMember, ConversationMemberId> {

    boolean existsByIdConversationIdAndIdUserId(UUID conversationId, UUID userId);
}
