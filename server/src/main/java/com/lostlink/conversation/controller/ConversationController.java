package com.lostlink.conversation.controller;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.ApiResponse;
import com.lostlink.common.security.UserPrincipal;
import com.lostlink.conversation.dto.ConversationResponse;
import com.lostlink.conversation.dto.MessageResponse;
import com.lostlink.conversation.dto.SendMessageRequest;
import com.lostlink.conversation.service.ConversationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;

    @PostMapping("/claims/{claimId}/conversation")
    public ApiResponse<ConversationResponse> openByClaim(
            @PathVariable UUID claimId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(conversationService.openOrGetByClaim(claimId, requireUserId(principal)));
    }

    @GetMapping("/conversations")
    public ApiResponse<List<ConversationResponse>> listMyConversations(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(conversationService.getMyConversations(requireUserId(principal)));
    }

    @GetMapping("/conversations/{id}/messages")
    public ApiResponse<List<MessageResponse>> getMessages(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(conversationService.getMessages(id, requireUserId(principal)));
    }

    @PostMapping("/conversations/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<MessageResponse> sendMessage(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SendMessageRequest request) {
        return ApiResponse.ok(
                "Message sent",
                conversationService.sendMessage(id, requireUserId(principal), request));
    }

    @PatchMapping("/conversations/{id}/read")
    public ApiResponse<Void> markAsRead(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        conversationService.markConversationAsRead(id, requireUserId(principal));
        return ApiResponse.ok("Messages marked as read", null);
    }

    private UUID requireUserId(UserPrincipal principal) {
        if (principal == null) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        return principal.userId();
    }
}
