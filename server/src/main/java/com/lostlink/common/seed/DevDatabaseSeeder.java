package com.lostlink.common.seed;

import com.lostlink.category.entity.Category;
import com.lostlink.category.repository.CategoryRepository;
import com.lostlink.claim.entity.Claim;
import com.lostlink.claim.entity.ClaimStatus;
import com.lostlink.claim.repository.ClaimRepository;
import com.lostlink.conversation.entity.Conversation;
import com.lostlink.conversation.entity.ConversationMember;
import com.lostlink.conversation.entity.Message;
import com.lostlink.conversation.repository.ConversationMemberRepository;
import com.lostlink.conversation.repository.ConversationRepository;
import com.lostlink.conversation.repository.MessageRepository;
import com.lostlink.location.entity.Location;
import com.lostlink.location.repository.LocationRepository;
import com.lostlink.moderation.entity.ModerationReason;
import com.lostlink.moderation.entity.ModerationReport;
import com.lostlink.moderation.entity.ModerationStatus;
import com.lostlink.moderation.repository.ModerationReportRepository;
import com.lostlink.notification.entity.Notification;
import com.lostlink.notification.repository.NotificationRepository;
import com.lostlink.notification.service.NotificationService;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import com.lostlink.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class DevDatabaseSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final LocationRepository locationRepository;
    private final ReportRepository reportRepository;
    private final ClaimRepository claimRepository;
    private final NotificationRepository notificationRepository;
    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository conversationMemberRepository;
    private final MessageRepository messageRepository;
    private final ModerationReportRepository moderationReportRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${app.seed.admin-email:admin@lostlink.dev}")
    private String adminEmail;

    @Value("${app.seed.admin-password:Admin@123456}")
    private String adminPassword;

    @Value("${app.seed.demo-user-password:User@123456}")
    private String demoUserPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            log.info("Dev database seeding is disabled (app.seed.enabled=false)");
            return;
        }

        ensureAdminExists();
        List<User> demoUsers = ensureDemoUsersExist();

        if (reportRepository.count() > 0) {
            log.info("Reports already exist in database; skipping demo content seed.");
            return;
        }

        Map<String, Category> categoriesBySlug = categoryRepository.findAllByOrderByNameAsc().stream()
                .collect(Collectors.toMap(Category::getSlug, Function.identity(), (a, b) -> a));

        if (categoriesBySlug.isEmpty()) {
            log.warn("No categories found in database; skipping demo report seed.");
            return;
        }

        List<Report> seededReports = seedReports(demoUsers, categoriesBySlug);
        List<Claim> seededClaims = seedClaims(demoUsers, seededReports);
        seedNotifications(seededClaims);
        seedConversationsAndMessages(seededClaims);
        seedModerationReports(demoUsers, seededReports);

        log.info("Dev database seed completed: 1 admin, {} demo users, {} reports, {} claims.",
                demoUsers.size(), seededReports.size(), seededClaims.size());
    }

    private User ensureAdminExists() {
        String normalizedEmail = adminEmail.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalizedEmail).orElseGet(() -> {
            User admin = new User();
            admin.setEmail(normalizedEmail);
            admin.setFullName("LostLink Admin");
            admin.setPhone("0900000001");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole("ADMIN");
            admin.setStatus("ACTIVE");
            log.info("Seeded dev ADMIN account: {}", normalizedEmail);
            return userRepository.save(admin);
        });
    }

    private List<User> ensureDemoUsersExist() {
        List<DemoUserSpec> specs = List.of(
                new DemoUserSpec("minh.nguyen@lostlink.dev", "Nguyễn Quang Minh", "0912345601"),
                new DemoUserSpec("linh.tran@lostlink.dev", "Trần Thùy Linh", "0912345602"),
                new DemoUserSpec("hung.pham@lostlink.dev", "Phạm Gia Hưng", "0912345603"),
                new DemoUserSpec("thao.le@lostlink.dev", "Lê Phương Thảo", "0912345604"),
                new DemoUserSpec("nam.hoang@lostlink.dev", "Hoàng Hải Nam", "0912345605")
        );

        List<User> result = new ArrayList<>();
        for (DemoUserSpec spec : specs) {
            User user = userRepository.findByEmailIgnoreCase(spec.email()).orElseGet(() -> {
                User u = new User();
                u.setEmail(spec.email());
                u.setFullName(spec.fullName());
                u.setPhone(spec.phone());
                u.setPasswordHash(passwordEncoder.encode(demoUserPassword));
                u.setRole("USER");
                u.setStatus("ACTIVE");
                return userRepository.save(u);
            });
            result.add(user);
        }
        return result;
    }

    private List<Report> seedReports(List<User> users, Map<String, Category> categories) {
        Category fallbackCat = categories.values().iterator().next();
        Instant now = Instant.now();

        List<SeedReportSpec> specs = List.of(
                new SeedReportSpec(0, "bags-wallets", ReportType.LOST, ReportStatus.OPEN,
                        "Mất ví da màu đen tại khu vực Cầu Giấy",
                        "Mình bị rơi một chiếc ví da bò màu đen gần cổng công viên Cầu Giấy, bên trong có căn cước công dân và một số thẻ ngân hàng mang tên Nguyễn Quang Minh.",
                        "Đen", "Hà Nội", "Cầu Giấy", "Cổng công viên Cầu Giấy", 21.0285, 105.7905, 1),
                new SeedReportSpec(1, "electronics", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được điện thoại iPhone 15 tại khuôn viên trường đại học",
                        "Mình nhặt được một chiếc iPhone 15 màu xanh dương có ốp lưng trong suốt tại ghế đá sân trường Đại học Bách Khoa Hà Nội.",
                        "Xanh dương", "Hà Nội", "Hai Bà Trưng", "Sân trường ĐH Bách Khoa", 21.0041, 105.8431, 2),
                new SeedReportSpec(2, "documents", ReportType.LOST, ReportStatus.OPEN,
                        "Mất thẻ sinh viên và thẻ gửi xe tại thư viện",
                        "Em làm rơi thẻ sinh viên ĐHQG TP.HCM kèm thẻ giữ xe tháng màu trắng ở khu vực tự học tầng 2 thư viện trung tâm.",
                        "Trắng", "TP. Hồ Chí Minh", "Thủ Đức", "Thư viện Trung tâm ĐHQG", 10.8700, 106.8030, 3),
                new SeedReportSpec(3, "electronics", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được tai nghe Bluetooth AirPods Pro tại quán cà phê",
                        "Quán mình có nhặt được hộp sạc AirPods Pro màu trắng bỏ quên ở bàn tầng 2. Chủ nhân vui lòng liên hệ mô tả tên thiết bị khi kết nối.",
                        "Trắng", "TP. Hồ Chí Minh", "Quận 1", "Đường Nguyễn Huệ", 10.7740, 106.7035, 5),
                new SeedReportSpec(4, "bags-wallets", ReportType.LOST, ReportStatus.OPEN,
                        "Mất balo màu đen trên xe buýt tuyến 32",
                        "Khoảng 17h30 chiều qua mình để quên balo laptop màu đen hiệu SimpleCarry trên xe buýt tuyến 32 đoạn đi qua Xuân Thủy.",
                        "Đen", "Hà Nội", "Cầu Giấy", "Trạm xe buýt Xuân Thủy", 21.0368, 105.7825, 8),
                new SeedReportSpec(1, "pets", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được mèo Anh lông ngắn màu trắng xám đi lạc",
                        "Bé mèo rất ngoan, đeo vòng cổ chuông màu đỏ, đi lạc vào hẻm đường Lê Văn Sỹ tối qua.",
                        "Trắng xám", "TP. Hồ Chí Minh", "Quận 3", "Hẻm 284 Lê Văn Sỹ", 10.7885, 106.6789, 10),
                new SeedReportSpec(0, "accessories", ReportType.LOST, ReportStatus.OPEN,
                        "Rơi chùm chìa khóa xe máy Honda và khóa phòng trọ",
                        "Chùm khóa gồm 1 chìa Smartkey Honda và 2 chìa khóa đồng có móc khóa hình phi hành gia nhỏ.",
                        "Bạc", "Đà Nẵng", "Hải Châu", "Gần cầu Rồng", 16.0611, 108.2275, 12),
                new SeedReportSpec(2, "clothing", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được áo khoác gió màu xanh rêu tại sân bóng",
                        "Sau trận bóng tối thứ 5 có bạn nào bỏ quên áo khoác gió Uniqlo size L màu xanh rêu ở khán đài A.",
                        "Xanh rêu", "Hà Nội", "Thanh Xuân", "Sân bóng Hoàng Minh Giám", 21.0052, 105.8022, 16),
                new SeedReportSpec(3, "electronics", ReportType.LOST, ReportStatus.OPEN,
                        "Thất lạc đồng hồ thông minh Apple Watch Series 9",
                        "Mình tháo đồng hồ khi rửa tay tại khu vực nhà vệ sinh tầng 3 TTTM Vincom Center và quên lấy lại.",
                        "Đen", "TP. Hồ Chí Minh", "Quận 1", "Vincom Center Đồng Khởi", 10.7782, 106.7019, 20),
                new SeedReportSpec(4, "documents", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được hộ chiếu và vé máy bay tại sân bay Nội Bài",
                        "Nhặt được quyển hộ chiếu bìa xanh tại sảnh chờ ga T1. Đã gửi lại quầy an ninh nhưng đăng thêm lên đây để chủ nhân biết.",
                        "Xanh đậm", "Hà Nội", "Sóc Sơn", "Sân bay Quốc tế Nội Bài", 21.2187, 105.8042, 24),
                new SeedReportSpec(0, "accessories", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được kính cận gọng titan màu vàng nhạt",
                        "Tìm thấy hộp kính màu nâu bên trong có kính cận gọng mảnh tại công viên Tao Đàn sáng nay.",
                        "Vàng nhạt", "TP. Hồ Chí Minh", "Quận 1", "Công viên Tao Đàn", 10.7745, 106.6922, 30),
                new SeedReportSpec(1, "bags-wallets", ReportType.LOST, ReportStatus.OPEN,
                        "Mất túi tote vải canvas màu kem đựng sổ tay",
                        "Trong túi có quyển sổ tay bìa da màu nâu và bút máy, rất quan trọng với mình vì có ghi chú công việc.",
                        "Kem", "Đà Nẵng", "Sơn Trà", "Bãi biển Mỹ Khê", 16.0592, 108.2464, 36),
                new SeedReportSpec(2, "pets", ReportType.LOST, ReportStatus.OPEN,
                        "Tìm chó Poodle màu nâu đỏ đi lạc khu vực Ninh Kiều",
                        "Bé tên Milo, nặng khoảng 4kg, lông xoăn nâu đỏ, rất nhát người lạ. Ai thấy xin báo giúp gia đình.",
                        "Nâu đỏ", "Cần Thơ", "Ninh Kiều", "Bến Ninh Kiều", 10.0342, 105.7876, 48),
                new SeedReportSpec(3, "electronics", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được sạc dự phòng Anker 20000mAh màu đen",
                        "Ai ngồi bàn góc cửa sổ thư viện Tạ Quang Bửu để quên cục sạc dự phòng Anker kèm dây Type-C.",
                        "Đen", "Hà Nội", "Hai Bà Trưng", "Thư viện Tạ Quang Bửu", 21.0049, 105.8442, 60),
                new SeedReportSpec(4, "others", ReportType.LOST, ReportStatus.OPEN,
                        "Quên bình giữ nhiệt Lock&Lock màu hồng phấn tại phòng gym",
                        "Bình 500ml có dán sticker hình con vịt nhỏ ở đáy bình.",
                        "Hồng", "TP. Hồ Chí Minh", "Bình Thạnh", "Đường Phan Xích Long", 10.7992, 106.6881, 72),
                new SeedReportSpec(0, "documents", ReportType.LOST, ReportStatus.OPEN,
                        "Rơi bằng lái xe A1 và đăng ký xe máy tại Hải Phòng",
                        "Rơi dọc đường Lạch Tray từ ngã tư Thành Đội đến cầu Rào.",
                        "Vàng", "Hải Phòng", "Ngô Quyền", "Đường Lạch Tray", 20.8449, 106.6881, 84),
                new SeedReportSpec(1, "electronics", ReportType.LOST, ReportStatus.OPEN,
                        "Mất máy tính bảng iPad Air kèm bút Apple Pencil",
                        "Để quên trong túi chống sốc màu xám tại quán trà sữa gần hồ Hoàn Kiếm.",
                        "Xám", "Hà Nội", "Hoàn Kiếm", "Phố Đinh Tiên Hoàng", 21.0287, 105.8523, 96),
                new SeedReportSpec(2, "accessories", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được đồng hồ Casio dây kim loại bạc",
                        "Nhặt được tại phòng thay đồ hồ bơi Phú Thọ chiều chủ nhật.",
                        "Bạc", "TP. Hồ Chí Minh", "Quận 11", "Hồ bơi Phú Thọ", 10.7689, 106.6567, 108),
                new SeedReportSpec(3, "clothing", ReportType.LOST, ReportStatus.OPEN,
                        "Để quên mũ bảo hiểm 3/4 màu trắng sọc đen",
                        "Mũ hiệu Royal có kính chắn gió, treo ở móc xe trước siêu thị Go! Đà Nẵng.",
                        "Trắng", "Đà Nẵng", "Thanh Khê", "Siêu thị Go! Đà Nẵng", 16.0668, 108.2102, 120),
                new SeedReportSpec(4, "bags-wallets", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được ví cầm tay nữ màu be tại nhà sách",
                        "Ví có khóa kéo màu vàng, nhặt được ở quầy văn phòng phẩm tầng 1 nhà sách Fahasa.",
                        "Be", "TP. Hồ Chí Minh", "Quận 5", "Nhà sách Nguyễn Huệ / Q5", 10.7554, 106.6669, 144),
                new SeedReportSpec(0, "others", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được đàn ukulele gỗ kích thước 21 inch",
                        "Ai tập đàn ở công viên Thống Nhất tối thứ 7 để quên bao đàn màu đen bên trong có cây ukulele.",
                        "Nâu gỗ", "Hà Nội", "Hai Bà Trưng", "Công viên Thống Nhất", 21.0168, 105.8407, 168),
                new SeedReportSpec(1, "documents", ReportType.FOUND, ReportStatus.OPEN,
                        "Nhặt được thẻ ngân hàng Vietcombank tại cây ATM",
                        "Thẻ bị kẹt lại sau khi rút tiền ở cây ATM đường 3/2, mình đã rút ra giữ hộ.",
                        "Xanh lá", "Cần Thơ", "Ninh Kiều", "Đường 3 Tháng 2", 10.0299, 105.7706, 192),
                new SeedReportSpec(2, "electronics", ReportType.FOUND, ReportStatus.RESOLVED,
                        "Đã trả lại laptop Dell XPS bỏ quên ở giảng đường",
                        "Đã xác minh và bàn giao lại cho chủ nhân qua LostLink.",
                        "Bạc", "Hà Nội", "Cầu Giấy", "ĐH Công Nghệ - ĐHQGHN", 21.0381, 105.7827, 216),
                new SeedReportSpec(3, "others", ReportType.LOST, ReportStatus.HIDDEN,
                        "Tin đăng thử nghiệm bị ẩn bởi kiểm duyệt",
                        "Nội dung không đầy đủ thông tin đồ vật bị thất lạc.",
                        "Khác", "TP. Hồ Chí Minh", "Quận 10", "Đường Sư Vạn Hạnh", 10.7721, 106.6678, 240)
        );

        List<Report> savedReports = new ArrayList<>();
        for (SeedReportSpec spec : specs) {
            Location loc = new Location();
            loc.setProvince(spec.province());
            loc.setDistrict(spec.district());
            loc.setAddressLabel(spec.addressLabel());
            loc.setLatitude(spec.lat());
            loc.setLongitude(spec.lng());
            Location savedLoc = locationRepository.save(loc);

            Instant created = now.minus(spec.hoursAgo(), ChronoUnit.HOURS);
            Report report = new Report();
            report.setUser(users.get(spec.userIndex()));
            report.setCategory(categories.getOrDefault(spec.categorySlug(), fallbackCat));
            report.setLocation(savedLoc);
            report.setReportType(spec.type());
            report.setStatus(spec.status());
            report.setTitle(spec.title());
            report.setDescription(spec.description());
            report.setColor(spec.color());
            report.setEventTime(created.minus(2, ChronoUnit.HOURS));
            report.setCreatedAt(created);
            report.setUpdatedAt(created);
            report.setPublishedAt(created);
            savedReports.add(reportRepository.save(report));
        }

        return savedReports;
    }

    private List<Claim> seedClaims(List<User> users, List<Report> reports) {
        List<Claim> claims = new ArrayList<>();

        // Claim 0: PENDING - Minh claims Linh's found iPhone 15 (report 1)
        claims.add(saveClaim(reports.get(1), users.get(0), ClaimStatus.PENDING,
                "Đây là máy của mình! Hình nền khóa là ảnh chú mèo trắng và 4 số cuối IMEI là 8492."));

        // Claim 1: APPROVED - Minh claims Thao's found AirPods Pro (report 3)
        claims.add(saveClaim(reports.get(3), users.get(0), ClaimStatus.APPROVED,
                "Khi kết nối Bluetooth tai nghe hiện tên 'AirPods của Quang Minh', bên trong nắp có vết xước nhỏ."));

        // Claim 2: PENDING - Hung claims Linh's found cat (report 5)
        claims.add(saveClaim(reports.get(5), users.get(2), ClaimStatus.PENDING,
                "Bé mèo tên Bông, có vòng cổ chuông đỏ và mặt trong tai trái có một nốt chấm nâu nhỏ."));

        // Claim 3: REJECTED - Nam claims Minh's found glasses (report 10)
        claims.add(saveClaim(reports.get(10), users.get(4), ClaimStatus.REJECTED,
                "Mình nghĩ đây là kính của mình bị rơi tuần trước."));

        // Claim 4: PENDING - Linh claims Hung's lost wallet? No, Linh (1) claims Minh's lost wallet (0) to return it
        claims.add(saveClaim(reports.get(0), users.get(1), ClaimStatus.PENDING,
                "Mình đang giữ một chiếc ví đen nhặt được ở cổng công viên Cầu Giấy, có đúng tên bạn trên CCCD không?"));

        // Claim 5: APPROVED - Thao claims Nam's found passport (report 9)
        claims.add(saveClaim(reports.get(9), users.get(3), ClaimStatus.APPROVED,
                "Hộ chiếu mang tên Lê Phương Thảo, sinh ngày 14/08/2003, chuyến bay VN215 đi TP.HCM."));

        return claims;
    }

    private Claim saveClaim(Report report, User claimant, ClaimStatus status, String answer) {
        Claim claim = new Claim();
        claim.setReport(report);
        claim.setClaimant(claimant);
        claim.setStatus(status);
        claim.setVerificationAnswer(answer);
        return claimRepository.save(claim);
    }

    private void seedNotifications(List<Claim> claims) {
        for (Claim claim : claims) {
            Notification ownerNotif = new Notification();
            ownerNotif.setUser(claim.getReport().getUser());
            ownerNotif.setType(NotificationService.TYPE_CLAIM_CREATED);
            ownerNotif.setData(Map.of(
                    "claimId", claim.getId().toString(),
                    "reportId", claim.getReport().getId().toString(),
                    "reportTitle", claim.getReport().getTitle(),
                    "claimantName", claim.getClaimant().getFullName()
            ));
            if (claim.getStatus() != ClaimStatus.PENDING) {
                ownerNotif.setReadAt(Instant.now().minus(1, ChronoUnit.HOURS));
            }
            notificationRepository.save(ownerNotif);

            if (claim.getStatus() == ClaimStatus.APPROVED || claim.getStatus() == ClaimStatus.REJECTED) {
                Notification claimantNotif = new Notification();
                claimantNotif.setUser(claim.getClaimant());
                claimantNotif.setType(claim.getStatus() == ClaimStatus.APPROVED
                        ? NotificationService.TYPE_CLAIM_APPROVED
                        : NotificationService.TYPE_CLAIM_REJECTED);
                claimantNotif.setData(Map.of(
                        "claimId", claim.getId().toString(),
                        "reportId", claim.getReport().getId().toString(),
                        "reportTitle", claim.getReport().getTitle(),
                        "ownerName", claim.getReport().getUser().getFullName()
                ));
                notificationRepository.save(claimantNotif);
            }
        }
    }

    private void seedConversationsAndMessages(List<Claim> claims) {
        // Conversation 1 (Claim 1 - APPROVED AirPods)
        createConversationWithMessages(claims.get(1), List.of(
                new SeedMsg(true, "Chào bạn, mình đã duyệt yêu cầu của bạn rồi nhé! Đúng tên thiết bị luôn."),
                new SeedMsg(false, "Cảm ơn bạn nhiều lắm! Chiều nay khoảng 17h mình qua Nguyễn Huệ nhận lại được không?"),
                new SeedMsg(true, "Được nhé, tới nơi bạn nhắn mình qua đây nha.")
        ));

        // Conversation 2 (Claim 0 - PENDING iPhone 15)
        createConversationWithMessages(claims.get(0), List.of(
                new SeedMsg(false, "Chào Linh, mình là Minh chủ chiếc iPhone 15. Bạn check giúp mình màn hình khóa nhé."),
                new SeedMsg(true, "Đúng hình nền mèo trắng rồi bạn ơi, hẹn bạn trưa mai ở cổng Bách Khoa nhé.")
        ));

        // Conversation 3 (Claim 5 - APPROVED Passport)
        createConversationWithMessages(claims.get(5), List.of(
                new SeedMsg(false, "May quá tìm được hộ chiếu kịp giờ bay, cảm ơn bạn Nam nhiều!"),
                new SeedMsg(true, "Không có gì đâu bạn, mình gửi ở quầy an ninh ga T1 cổng số 2 nhé.")
        ));
    }

    private void createConversationWithMessages(Claim claim, List<SeedMsg> seedMessages) {
        Conversation conv = new Conversation();
        conv.setClaim(claim);
        Conversation savedConv = conversationRepository.save(conv);

        User owner = claim.getReport().getUser();
        User claimant = claim.getClaimant();
        conversationMemberRepository.saveAll(List.of(
                new ConversationMember(savedConv, owner),
                new ConversationMember(savedConv, claimant)
        ));

        Instant baseTime = Instant.now().minus(3, ChronoUnit.HOURS);
        for (int i = 0; i < seedMessages.size(); i++) {
            SeedMsg sm = seedMessages.get(i);
            Message msg = new Message();
            msg.setConversation(savedConv);
            msg.setSender(sm.fromOwner() ? owner : claimant);
            msg.setContent(sm.content());
            msg.setCreatedAt(baseTime.plus(i * 15L, ChronoUnit.MINUTES));
            if (i < seedMessages.size() - 1) {
                msg.setReadAt(baseTime.plus(i * 15L + 5L, ChronoUnit.MINUTES));
            }
            messageRepository.save(msg);
        }
    }

    private void seedModerationReports(List<User> users, List<Report> reports) {
        saveModeration(users.get(1), reports.get(8), ModerationReason.WRONG_INFORMATION,
                "Địa điểm ghi Vincom nhưng mô tả lại nhắc khu vực khác.", ModerationStatus.PENDING, null);
        saveModeration(users.get(2), reports.get(14), ModerationReason.SPAM,
                "Tin đăng trùng lặp nhiều lần trong ngày.", ModerationStatus.REVIEWED, null);
        saveModeration(users.get(4), reports.get(23), ModerationReason.INAPPROPRIATE_CONTENT,
                "Tin thử nghiệm không có thông tin đồ vật thực tế.", ModerationStatus.RESOLVED, Instant.now());
        saveModeration(users.get(0), reports.get(6), ModerationReason.OTHER,
                "Báo cáo nhầm, thông tin bài đăng hoàn toàn hợp lệ.", ModerationStatus.REJECTED, Instant.now());
    }

    private void saveModeration(
            User reporter,
            Report target,
            ModerationReason reason,
            String details,
            ModerationStatus status,
            Instant resolvedAt) {
        ModerationReport mod = new ModerationReport();
        mod.setReporter(reporter);
        mod.setTargetReport(target);
        mod.setReason(reason);
        mod.setDetails(details);
        mod.setStatus(status);
        mod.setResolvedAt(resolvedAt);
        moderationReportRepository.save(mod);
    }

    private record DemoUserSpec(String email, String fullName, String phone) {
    }

    private record SeedReportSpec(
            int userIndex,
            String categorySlug,
            ReportType type,
            ReportStatus status,
            String title,
            String description,
            String color,
            String province,
            String district,
            String addressLabel,
            double lat,
            double lng,
            long hoursAgo
    ) {
    }

    private record SeedMsg(boolean fromOwner, String content) {
    }
}
