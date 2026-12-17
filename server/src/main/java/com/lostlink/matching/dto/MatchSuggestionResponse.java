package com.lostlink.matching.dto;

import com.lostlink.report.dto.ReportResponse;

import java.util.List;

public record MatchSuggestionResponse(
        ReportResponse report,
        int score,
        List<String> reasons
) {
}
