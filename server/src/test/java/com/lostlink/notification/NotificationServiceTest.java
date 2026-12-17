package com.lostlink.notification;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.notification.dto.NotificationResponse;
import com.lostlink.notification.entity.Notification;
import com.lostlink.notification.repository.NotificationRepository;
import com.lostlink.notification.service.NotificationService;
import com.lostlink.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void markAsRead_byOwner_setsReadAt() {
        UUID userId = UUID.randomUUID();
        UUID notificationId = UUID.randomUUID();

        User user = new User();
        user.setId(userId);

        Notification notification = new Notification();
        notification.setId(notificationId);
        notification.setUser(user);
        notification.setType(NotificationService.TYPE_CLAIM_CREATED);
        notification.setData(Map.of("reportTitle", "Lost Wallet"));

        when(notificationRepository.findById(notificationId)).thenReturn(Optional.of(notification));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        NotificationResponse response = notificationService.markAsRead(notificationId, userId);

        assertThat(response.read()).isTrue();
        assertThat(response.readAt()).isNotNull();
    }

    @Test
    void markAsRead_byAnotherUser_throwsForbidden() {
        UUID ownerId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        UUID notificationId = UUID.randomUUID();

        User owner = new User();
        owner.setId(ownerId);

        Notification notification = new Notification();
        notification.setId(notificationId);
        notification.setUser(owner);
        notification.setType(NotificationService.TYPE_CLAIM_CREATED);

        when(notificationRepository.findById(notificationId)).thenReturn(Optional.of(notification));

        assertThatThrownBy(() -> notificationService.markAsRead(notificationId, otherId))
                .isInstanceOf(AppException.class)
                .extracting(ex -> ((AppException) ex).getErrorCode())
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void markAllAsRead_updatesUnreadForUser() {
        UUID userId = UUID.randomUUID();
        when(notificationRepository.markAllAsReadByUserId(eq(userId), any())).thenReturn(3);

        int updated = notificationService.markAllAsRead(userId);

        assertThat(updated).isEqualTo(3);
        verify(notificationRepository).markAllAsReadByUserId(eq(userId), any());
    }
}
