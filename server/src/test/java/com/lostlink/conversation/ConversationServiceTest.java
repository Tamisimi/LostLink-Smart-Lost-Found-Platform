package com.lostlink.conversation;

import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import com.lostlink.claim.repository.ClaimRepository;
import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.conversation.dto.ConversationResponse;
import com.lostlink.conversation.dto.MessageResponse;
import com.lostlink.conversation.dto.SendMessageRequest;
import com.lostlink.conversation.entity.Conversation;
import com.lostlink.conversation.entity.Message;
import com.lostlink.conversation.repository.ConversationMemberRepository;
import com.lostlink.conversation.repository.ConversationRepository;
import com.lostlink.conversation.repository.MessageRepository;
import com.lostlink.conversation.service.ConversationService;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportType;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ConversationServiceTest {

    @Mock
    private ConversationRepository conversationRepository;

    @Mock
    private ConversationMemberRepository memberRepository;

    @Mock
    private MessageRepository messageRepository;

    @Mock
    private ClaimRepository claimRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ConversationService conversationService;

    private UUID ownerId;
    private UUID claimantId;
    private UUID outsiderId;
    private UUID claimId;
    private UUID conversationId;
    private User owner;
    private User claimant;
    private Claim claim;
    private Conversation conversation;

    @BeforeEach
    void setUp() {
        ownerId = UUID.randomUUID();
        claimantId = UUID.randomUUID();
        outsiderId = UUID.randomUUID();
        claimId = UUID.randomUUID();
        conversationId = UUID.randomUUID();

        owner = new User();
        owner.setId(ownerId);
        owner.setFullName("Owner User");

        claimant = new User();
        claimant.setId(claimantId);
        claimant.setFullName("Claimant User");

        Report report = new Report();
        report.setId(UUID.randomUUID());
        report.setUser(owner);
        report.setTitle("Found Black Wallet");
        report.setReportType(ReportType.FOUND);

        claim = new Claim();
        claim.setId(claimId);
        claim.setReport(report);
        claim.setClaimant(claimant);
        claim.setStatus(ClaimStatus.PENDING);

        conversation = new Conversation();
        conversation.setId(conversationId);
        conversation.setClaim(claim);
    }

    @Test
    void openOrGetByClaim_forParticipant_createsConversationAndMembers() {
        when(claimRepository.findWithDetailsById(claimId)).thenReturn(Optional.of(claim));
        when(conversationRepository.findByClaimId(claimId)).thenReturn(Optional.empty());
        when(conversationRepository.save(any(Conversation.class))).thenAnswer(inv -> {
            Conversation c = inv.getArgument(0);
            c.setId(conversationId);
            return c;
        });
        when(messageRepository.findTopByConversationIdOrderByCreatedAtDesc(conversationId))
                .thenReturn(Optional.empty());
        when(messageRepository.countByConversationIdAndSenderIdNotAndReadAtIsNull(conversationId, claimantId))
                .thenReturn(0L);

        ConversationResponse response = conversationService.openOrGetByClaim(claimId, claimantId);

        assertThat(response.id()).isEqualTo(conversationId);
        assertThat(response.otherUser().id()).isEqualTo(ownerId);
        verify(memberRepository).saveAll(any());
    }

    @Test
    void openOrGetByClaim_forOutsider_throwsForbidden() {
        when(claimRepository.findWithDetailsById(claimId)).thenReturn(Optional.of(claim));

        assertThatThrownBy(() -> conversationService.openOrGetByClaim(claimId, outsiderId))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void getMessages_forNonMember_throwsForbidden() {
        when(conversationRepository.existsById(conversationId)).thenReturn(true);
        when(memberRepository.existsByIdConversationIdAndIdUserId(conversationId, outsiderId)).thenReturn(false);

        assertThatThrownBy(() -> conversationService.getMessages(conversationId, outsiderId))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void sendMessage_forMember_savesAndReturnsMessage() {
        when(conversationRepository.findWithDetailsById(conversationId)).thenReturn(Optional.of(conversation));
        when(conversationRepository.existsById(conversationId)).thenReturn(true);
        when(memberRepository.existsByIdConversationIdAndIdUserId(conversationId, claimantId)).thenReturn(true);
        when(userRepository.findById(claimantId)).thenReturn(Optional.of(claimant));
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> {
            Message m = inv.getArgument(0);
            m.setId(UUID.randomUUID());
            return m;
        });

        MessageResponse response = conversationService.sendMessage(
                conversationId, claimantId, new SendMessageRequest("  Hello, I lost this wallet!  "));

        assertThat(response.content()).isEqualTo("Hello, I lost this wallet!");
        assertThat(response.senderId()).isEqualTo(claimantId);
    }

    @Test
    void markConversationAsRead_forMember_updatesMessages() {
        when(conversationRepository.existsById(conversationId)).thenReturn(true);
        when(memberRepository.existsByIdConversationIdAndIdUserId(conversationId, ownerId)).thenReturn(true);
        when(messageRepository.markAsRead(eq(conversationId), eq(ownerId), any())).thenReturn(2);

        int updated = conversationService.markConversationAsRead(conversationId, ownerId);

        assertThat(updated).isEqualTo(2);
    }
}
