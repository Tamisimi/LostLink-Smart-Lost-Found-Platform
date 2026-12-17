package com.lostlink.notification.service;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.common.response.PageResponse;
import com.lostlink.notification.dto.NotificationResponse;
import com.lostlink.notification.entity.Notification;
import com.lostlink.notification.repository.NotificationRepository;
import com.lostlink.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    public static final String TYPE_CLAIM_CREATED = "CLAIM_CREATED";
    public static final String TYPE_CLAIM_APPROVED = "CLAIM_APPROVED";
    public static final String TYPE_CLAIM_REJECTED = "CLAIM_REJECTED";

    private static final int MAX_PAGE_SIZE = 50;

    private final NotificationRepository notificationRepository;

    @Transactional
    public void createNotification(User recipient, String type, Map<String, Object> data) {
        Notification notification = new Notification();
        notification.setUser(recipient);
        notification.setType(type);
        notification.setData(data != null ? data : Map.of());
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getMyNotifications(UUID userId, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), MAX_PAGE_SIZE));
        return PageResponse.from(
                notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                        .map(NotificationResponse::from));
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public NotificationResponse markAsRead(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Notification not found"));

        if (!notification.getUser().getId().equals(userId)) {
            throw new AppException(ErrorCode.FORBIDDEN, "You can only update your own notifications");
        }

        if (notification.getReadAt() == null) {
            notification.setReadAt(Instant.now());
            notification = notificationRepository.save(notification);
        }

        return NotificationResponse.from(notification);
    }

    @Transactional
    public int markAllAsRead(UUID userId) {
        return notificationRepository.markAllAsReadByUserId(userId, Instant.now());
    }
}
