package com.lostlink.conversation.service;

import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.repository.ClaimRepository;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.conversation.dto.ConversationResponse;
import com.lostlink.conversation.dto.MessageResponse;
import com.lostlink.conversation.dto.SendMessageRequest;
import com.lostlink.conversation.entity.Conversation;
import com.lostlink.conversation.entity.ConversationMember;
import com.lostlink.conversation.entity.Message;
import com.lostlink.conversation.repository.ConversationMemberRepository;
import com.lostlink.conversation.repository.ConversationRepository;
import com.lostlink.conversation.repository.MessageRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final MessageRepository messageRepository;
    private final ClaimRepository claimRepository;
    private final UserRepository userRepository;

    @Transactional
    public ConversationResponse openOrGetByClaim(UUID claimId, UUID currentUserId) {
        Claim claim = claimRepository.findWithDetailsById(claimId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Claim not found"));

        User owner = claim.getReport().getUser();
        User claimant = claim.getClaimant();
        if (!owner.getId().equals(currentUserId) && !claimant.getId().equals(currentUserId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "Only the report owner or claimant can access this conversation");
        }

        Conversation conversation = conversationRepository.findByClaimId(claimId).orElseGet(() -> {
            Conversation created = new Conversation();
            created.setClaim(claim);
            Conversation saved = conversationRepository.save(created);
            memberRepository.saveAll(List.of(
                    new ConversationMember(saved, owner),
                    new ConversationMember(saved, claimant)
            ));
            return saved;
        });

        Message lastMessage = messageRepository.findTopByConversationIdOrderByCreatedAtDesc(conversation.getId())
                .orElse(null);
        long unreadCount = messageRepository.countByConversationIdAndSenderIdNotAndReadAtIsNull(
                conversation.getId(), currentUserId);

        return ConversationResponse.from(conversation, currentUserId, lastMessage, unreadCount);
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> getMyConversations(UUID currentUserId) {
        return conversationRepository.findByMemberUserId(currentUserId).stream()
                .map(conv -> {
                    Message last = messageRepository.findTopByConversationIdOrderByCreatedAtDesc(conv.getId())
                            .orElse(null);
                    long unread = messageRepository.countByConversationIdAndSenderIdNotAndReadAtIsNull(
                            conv.getId(), currentUserId);
                    return ConversationResponse.from(conv, currentUserId, last, unread);
                })
                .sorted(Comparator.comparing(
                        (ConversationResponse c) -> c.lastMessage() != null
                                ? c.lastMessage().createdAt()
                                : c.createdAt(),
                        Comparator.reverseOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> getMessages(UUID conversationId, UUID currentUserId) {
        verifyMembership(conversationId, currentUserId);
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId).stream()
                .map(MessageResponse::from)
                .toList();
    }

    @Transactional
    public MessageResponse sendMessage(UUID conversationId, UUID currentUserId, SendMessageRequest request) {
        Conversation conversation = conversationRepository.findWithDetailsById(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Conversation not found"));

        verifyMembership(conversationId, currentUserId);

        User sender = userRepository.findById(currentUserId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "User not found"));

        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(sender);
        message.setContent(request.content().trim());

        Message saved = messageRepository.save(message);
        return MessageResponse.from(saved);
    }

    @Transactional
    public int markConversationAsRead(UUID conversationId, UUID currentUserId) {
        verifyMembership(conversationId, currentUserId);
        return messageRepository.markAsRead(conversationId, currentUserId, Instant.now());
    }

    private void verifyMembership(UUID conversationId, UUID currentUserId) {
        if (!conversationRepository.existsById(conversationId)) {
            throw new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Conversation not found");
        }
        if (!memberRepository.existsByIdConversationIdAndIdUserId(conversationId, currentUserId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "You are not a participant in this conversation");
        }
    }
}
