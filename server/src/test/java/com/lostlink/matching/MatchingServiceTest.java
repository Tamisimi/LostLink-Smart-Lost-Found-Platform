package com.lostlink.matching;

import com.lostlink.category.entity.Category;
import com.lostlink.location.entity.Location;
import com.lostlink.matching.dto.MatchSuggestionResponse;
import com.lostlink.matching.service.MatchingService;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;
import com.lostlink.report.repository.ReportImageRepository;
import com.lostlink.report.repository.ReportRepository;
import com.lostlink.user.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MatchingServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private ReportImageRepository reportImageRepository;

    @InjectMocks
    private MatchingService matchingService;

    @Test
    void getSuggestedMatches_scoresOppositeTypeByCategoryLocationAndTitle() {
        UUID electronicsId = UUID.randomUUID();
        UUID otherCategoryId = UUID.randomUUID();

        Category electronics = new Category();
        electronics.setId(electronicsId);
        electronics.setName("Electronics");
        electronics.setSlug("electronics");

        Category bags = new Category();
        bags.setId(otherCategoryId);
        bags.setName("Bags");
        bags.setSlug("bags");

        User owner1 = new User();
        owner1.setId(UUID.randomUUID());
        owner1.setFullName("Owner 1");

        User owner2 = new User();
        owner2.setId(UUID.randomUUID());
        owner2.setFullName("Owner 2");

        Location hcmD1 = new Location();
        hcmD1.setProvince("Ho Chi Minh");
        hcmD1.setDistrict("District 1");

        Location haNoi = new Location();
        haNoi.setProvince("Ha Noi");
        haNoi.setDistrict("Cau Giay");

        Report lost = new Report();
        lost.setId(UUID.randomUUID());
        lost.setUser(owner1);
        lost.setCategory(electronics);
        lost.setLocation(hcmD1);
        lost.setReportType(ReportType.LOST);
        lost.setTitle("Lost Black iPhone 15");
        lost.setDescription("Lost near Ben Thanh");
        lost.setEventTime(Instant.now());

        Report strongMatch = new Report();
        strongMatch.setId(UUID.randomUUID());
        strongMatch.setUser(owner2);
        strongMatch.setCategory(electronics);
        strongMatch.setLocation(hcmD1);
        strongMatch.setReportType(ReportType.FOUND);
        strongMatch.setTitle("Found Black iPhone 15");
        strongMatch.setDescription("Found at District 1");
        strongMatch.setEventTime(Instant.now());

        Report weakNonMatch = new Report();
        weakNonMatch.setId(UUID.randomUUID());
        weakNonMatch.setUser(owner2);
        weakNonMatch.setCategory(bags);
        weakNonMatch.setLocation(haNoi);
        weakNonMatch.setReportType(ReportType.FOUND);
        weakNonMatch.setTitle("Found Red Backpack");
        weakNonMatch.setDescription("Found in Ha Noi");
        weakNonMatch.setEventTime(Instant.now());

        when(reportRepository.findByIdAndDeletedAtIsNull(lost.getId())).thenReturn(Optional.of(lost));
        when(reportRepository.findTop50ByStatusAndReportTypeAndDeletedAtIsNullOrderByCreatedAtDesc(
                ReportStatus.OPEN, ReportType.FOUND)).thenReturn(List.of(weakNonMatch, strongMatch));
        when(reportImageRepository.findByReportIdInOrderByDisplayOrderAsc(anyCollection())).thenReturn(List.of());

        List<MatchSuggestionResponse> matches = matchingService.getSuggestedMatches(lost.getId());

        assertThat(matches).hasSize(1);
        assertThat(matches.getFirst().report().id()).isEqualTo(strongMatch.getId());
        assertThat(matches.getFirst().score()).isGreaterThanOrEqualTo(80);
        assertThat(matches.getFirst().reasons()).contains("Same category", "Same province/city", "Same district", "Similar title");
    }
}
