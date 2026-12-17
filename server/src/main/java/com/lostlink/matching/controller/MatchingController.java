package com.lostlink.matching.controller;

import com.lostlink.common.response.ApiResponse;
import com.lostlink.matching.dto.MatchSuggestionResponse;
import com.lostlink.matching.service.MatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class MatchingController {

    private final MatchingService matchingService;

    @GetMapping("/{reportId}/matches")
    public ApiResponse<List<MatchSuggestionResponse>> getMatches(@PathVariable UUID reportId) {
        return ApiResponse.ok(matchingService.getSuggestedMatches(reportId));
    }
}
