package com.dailo.app.controller;

import com.dailo.app.common.ApiResponse;
import com.dailo.app.dto.SiteDto;
import com.dailo.app.security.CustomUserDetails;
import com.dailo.app.service.AdminService;
import com.dailo.app.service.AppSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 관리자 페이지 API — SecurityConfig에서 /api/admin/** = ROLE_ADMIN (member.role=ADMIN, DB에서만 지정)
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final AppSettingService settingService;

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<SiteDto.Dashboard>> dashboard() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.dashboard()));
    }

    @GetMapping("/members")
    public ResponseEntity<ApiResponse<List<SiteDto.MemberRow>>> members(
            @RequestParam(required = false) String q, @RequestParam(required = false) String status) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.members(q, status)));
    }

    @GetMapping("/notices")
    public ResponseEntity<ApiResponse<List<SiteDto.NoticeResponse>>> notices() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.notices()));
    }

    @PostMapping("/notices")
    public ResponseEntity<ApiResponse<SiteDto.NoticeResponse>> createNotice(
            @AuthenticationPrincipal CustomUserDetails user, @RequestBody SiteDto.NoticeRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("공지를 올렸어요.", adminService.createNotice(user.getUsername(), req)));
    }

    @PutMapping("/notices/{id}")
    public ResponseEntity<ApiResponse<SiteDto.NoticeResponse>> updateNotice(
            @AuthenticationPrincipal CustomUserDetails user, @PathVariable Long id, @RequestBody SiteDto.NoticeRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("공지를 고쳤어요.", adminService.updateNotice(user.getUsername(), id, req)));
    }

    @DeleteMapping("/notices/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNotice(@AuthenticationPrincipal CustomUserDetails user, @PathVariable Long id) {
        adminService.deleteNotice(user.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.ok("공지를 지웠어요.", null));
    }

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<List<SiteDto.SettingItem>>> settings() {
        return ResponseEntity.ok(ApiResponse.ok(settingService.list()));
    }

    @PutMapping("/settings/{key}")
    public ResponseEntity<ApiResponse<List<SiteDto.SettingItem>>> changeSetting(
            @AuthenticationPrincipal CustomUserDetails user, @PathVariable String key, @RequestBody SiteDto.SettingRequest req) {
        adminService.changeSetting(user.getUsername(), key, req);
        return ResponseEntity.ok(ApiResponse.ok("저장했어요.", settingService.list()));
    }

    @GetMapping("/logs")
    public ResponseEntity<ApiResponse<List<SiteDto.LogRow>>> logs(@RequestParam(defaultValue = "200") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.logs(limit)));
    }
}
