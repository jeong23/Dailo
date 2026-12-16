package com.dailo.app.controller;

import com.dailo.app.common.ApiResponse;
import com.dailo.app.dto.SiteDto;
import com.dailo.app.repository.NoticeRepository;
import com.dailo.app.service.AppSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 로그인 없이 읽는 API — 대표 홈페이지(공지·설정)와 앱 공지 팝업. SecurityConfig permitAll(/api/public/**), GET만
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PublicController {

    private final NoticeRepository noticeRepository;
    private final AppSettingService settingService;

    @GetMapping("/config")
    public ResponseEntity<ApiResponse<SiteDto.PublicConfig>> config() {
        return ResponseEntity.ok(ApiResponse.ok(settingService.publicConfig()));
    }

    // 게시된 공지만. popup=true면 앱 팝업용(최근 3개)
    @GetMapping("/notices")
    public ResponseEntity<ApiResponse<List<SiteDto.NoticeResponse>>> notices(
            @RequestParam(defaultValue = "false") boolean popup, @RequestParam(defaultValue = "20") int limit) {
        var page = PageRequest.of(0, Math.max(1, Math.min(limit, 50)));
        var list = popup
                ? noticeRepository.findByPublishedTrueAndPopupTrueOrderByCreatedAtDesc(PageRequest.of(0, 3))
                : noticeRepository.findByPublishedTrueOrderByPinnedDescCreatedAtDesc(page);
        return ResponseEntity.ok(ApiResponse.ok(list.stream().map(SiteDto.NoticeResponse::from).toList()));
    }

    @GetMapping("/notices/{id}")
    public ResponseEntity<ApiResponse<SiteDto.NoticeResponse>> notice(@PathVariable Long id) {
        var n = noticeRepository.findById(id).filter(x -> Boolean.TRUE.equals(x.getPublished()))
                .orElseThrow(() -> new IllegalArgumentException("공지를 찾을 수 없어요."));
        return ResponseEntity.ok(ApiResponse.ok(SiteDto.NoticeResponse.from(n)));
    }
}
