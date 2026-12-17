package com.lostlink.seed;

import com.lostlink.category.entity.Category;
import com.lostlink.category.repository.CategoryRepository;
import com.lostlink.claim.repository.ClaimRepository;
import com.lostlink.common.seed.DevDatabaseSeeder;
import com.lostlink.conversation.repository.ConversationMemberRepository;
import com.lostlink.conversation.repository.ConversationRepository;
import com.lostlink.conversation.repository.MessageRepository;
import com.lostlink.location.repository.LocationRepository;
import com.lostlink.moderation.repository.ModerationReportRepository;
import com.lostlink.notification.repository.NotificationRepository;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DevDatabaseSeederTest {

    @Mock private UserRepository userRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private LocationRepository locationRepository;
    @Mock private ReportRepository reportRepository;
    @Mock private ClaimRepository claimRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private ConversationRepository conversationRepository;
    @Mock private ConversationMemberRepository conversationMemberRepository;
    @Mock private MessageRepository messageRepository;
    @Mock private ModerationReportRepository moderationReportRepository;
    @Mock private PasswordEncoder passwordEncoder;

    @InjectMocks
    private DevDatabaseSeeder seeder;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(seeder, "seedEnabled", true);
        ReflectionTestUtils.setField(seeder, "adminEmail", "admin@lostlink.dev");
        ReflectionTestUtils.setField(seeder, "adminPassword", "Admin@123456");
        ReflectionTestUtils.setField(seeder, "demoUserPassword", "User@123456");
    }

    @Test
    void run_createsAdminWithEncodedPasswordAndRoleAdmin() {
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$12$encodedHash");
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });
        when(reportRepository.count()).thenReturn(1L); // skip reports

        seeder.run(new DefaultApplicationArguments());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository, org.mockito.Mockito.atLeastOnce()).save(userCaptor.capture());

        User admin = userCaptor.getAllValues().stream()
                .filter(u -> "admin@lostlink.dev".equals(u.getEmail()))
                .findFirst()
                .orElseThrow();

        assertThat(admin.getRole()).isEqualTo("ADMIN");
        assertThat(admin.getPasswordHash()).isEqualTo("$2a$12$encodedHash");
        verify(reportRepository, never()).save(any());
    }

    @Test
    void run_whenDisabled_doesNothing() {
        ReflectionTestUtils.setField(seeder, "seedEnabled", false);

        seeder.run(new DefaultApplicationArguments());

        verify(userRepository, never()).save(any());
        verify(reportRepository, never()).save(any());
    }

    @Test
    void run_whenReportsEmpty_seedsReportsAndRelatedData() {
        Category cat = new Category();
        cat.setId(UUID.randomUUID());
        cat.setName("Electronics");
        cat.setSlug("electronics");

        when(passwordEncoder.encode(anyString())).thenReturn("$2a$12$encodedHash");
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });
        when(reportRepository.count()).thenReturn(0L);
        when(categoryRepository.findAllByOrderByNameAsc()).thenReturn(List.of(cat));
        when(locationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(reportRepository.save(any())).thenAnswer(inv -> {
            var r = (com.lostlink.report.entity.Report) inv.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });
        when(claimRepository.save(any())).thenAnswer(inv -> {
            var c = (com.lostlink.claim.entity.Claim) inv.getArgument(0);
            c.setId(UUID.randomUUID());
            return c;
        });
        when(conversationRepository.save(any())).thenAnswer(inv -> {
            var conv = (com.lostlink.conversation.entity.Conversation) inv.getArgument(0);
            conv.setId(UUID.randomUUID());
            return conv;
        });

        seeder.run(new DefaultApplicationArguments());

        verify(reportRepository, org.mockito.Mockito.times(24)).save(any());
        verify(claimRepository, org.mockito.Mockito.times(6)).save(any());
        verify(moderationReportRepository, org.mockito.Mockito.times(4)).save(any());
    }
}
