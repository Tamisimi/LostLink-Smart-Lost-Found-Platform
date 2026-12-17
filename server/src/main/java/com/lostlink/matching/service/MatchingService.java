package com.lostlink.matching.service;

import com.lostlink.common.exception.AppException;
import com.lostlink.common.exception.ErrorCode;
import com.lostlink.location.entity.Location;
import com.lostlink.matching.dto.MatchSuggestionResponse;
import com.lostlink.report.dto.ReportResponse;
import com.lostlink.report.entity.Report;
import com.lostlink.report.entity.ReportImage;
import com.lostlink.report.entity.ReportStatus;
import com.lostlink.report.entity.ReportType;
import com.lostlink.report.repository.ReportImageRepository;
import com.lostlink.report.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MatchingService {

    private static final int MIN_MATCH_SCORE = 20;
    private static final int MAX_SUGGESTIONS = 5;

    private final ReportRepository reportRepository;
    private final ReportImageRepository reportImageRepository;

    @Transactional(readOnly = true)
    public List<MatchSuggestionResponse> getSuggestedMatches(UUID reportId) {
        Report source = reportRepository.findByIdAndDeletedAtIsNull(reportId)
                .orElseThrow(() -> new AppException(ErrorCode.REPORT_NOT_FOUND));

        ReportType targetType = source.getReportType() == ReportType.LOST
                ? ReportType.FOUND
                : ReportType.LOST;

        List<Report> candidates = reportRepository
                .findTop50ByStatusAndReportTypeAndDeletedAtIsNullOrderByCreatedAtDesc(ReportStatus.OPEN, targetType);

        List<ScoredReport> scored = new ArrayList<>();
        for (Report candidate : candidates) {
            if (candidate.getId().equals(source.getId())) {
                continue;
            }
            if (candidate.getUser().getId().equals(source.getUser().getId())) {
                continue;
            }

            ScoredReport match = scoreCandidate(source, candidate);
            if (match.score() >= MIN_MATCH_SCORE) {
                scored.add(match);
            }
        }

        List<ScoredReport> top = scored.stream()
                .sorted(Comparator.comparingInt(ScoredReport::score).reversed())
                .limit(MAX_SUGGESTIONS)
                .toList();

        if (top.isEmpty()) {
            return List.of();
        }

        List<UUID> topIds = top.stream().map(s -> s.report().getId()).toList();
        Map<UUID, List<ReportImage>> imagesByReportId = reportImageRepository
                .findByReportIdInOrderByDisplayOrderAsc(topIds)
                .stream()
                .collect(Collectors.groupingBy(img -> img.getReport().getId()));

        return top.stream()
                .map(s -> new MatchSuggestionResponse(
                        ReportResponse.from(s.report(), imagesByReportId.getOrDefault(s.report().getId(), List.of())),
                        s.score(),
                        s.reasons()))
                .toList();
    }

    private ScoredReport scoreCandidate(Report source, Report candidate) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (source.getCategory().getId().equals(candidate.getCategory().getId())) {
            score += 40;
            reasons.add("Same category");
        }

        Location srcLoc = source.getLocation();
        Location candLoc = candidate.getLocation();
        if (srcLoc != null && candLoc != null) {
            if (equalsIgnoreCaseTrimmed(srcLoc.getProvince(), candLoc.getProvince())) {
                score += 20;
                reasons.add("Same province/city");
                if (equalsIgnoreCaseTrimmed(srcLoc.getDistrict(), candLoc.getDistrict())) {
                    score += 10;
                    reasons.add("Same district");
                }
            }
        }

        int titleScore = computeTitleScore(source.getTitle(), candidate.getTitle());
        if (titleScore > 0) {
            score += titleScore;
            reasons.add("Similar title");
        }

        return new ScoredReport(candidate, score, reasons);
    }

    private int computeTitleScore(String titleA, String titleB) {
        Set<String> tokensA = tokenize(titleA);
        Set<String> tokensB = tokenize(titleB);
        if (tokensA.isEmpty() || tokensB.isEmpty()) {
            return 0;
        }

        long common = tokensA.stream().filter(tokensB::contains).count();
        if (common == 0) {
            return 0;
        }
        int denominator = Math.max(tokensA.size(), tokensB.size());
        return (int) Math.round((double) common / denominator * 30.0);
    }

    private Set<String> tokenize(String text) {
        if (text == null || text.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))
                .filter(t -> t.length() >= 2)
                .collect(Collectors.toCollection(HashSet::new));
    }

    private boolean equalsIgnoreCaseTrimmed(String a, String b) {
        if (a == null || b == null || a.isBlank() || b.isBlank()) {
            return false;
        }
        return a.trim().equalsIgnoreCase(b.trim());
    }

    private record ScoredReport(Report report, int score, List<String> reasons) {
    }
}
