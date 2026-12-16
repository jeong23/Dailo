package com.dailo.app.dto;

import com.dailo.app.entity.AdminLog;
import com.dailo.app.entity.Notice;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// 대표 홈페이지(공개) + 관리자 페이지 DTO 묶음
public class SiteDto {

    // 로그인 없이 읽는 서비스 설정 — 홈페이지·로그인·세션 타이머가 사용
    @Getter
    @AllArgsConstructor
    public static class PublicConfig {
        private int idleMinutes;
        private boolean signupOpen;
    }

    @Getter
    @AllArgsConstructor
    public static class NoticeResponse {
        private Long id;
        private String category;
        private String title;
        private String body;
        private boolean pinned;
        private boolean published;
        private boolean popup;
        private String author;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public static NoticeResponse from(Notice n) {
            return new NoticeResponse(n.getId(), n.getCategory(), n.getTitle(), n.getBody(),
                    Boolean.TRUE.equals(n.getPinned()), Boolean.TRUE.equals(n.getPublished()), Boolean.TRUE.equals(n.getPopup()),
                    n.getAuthor(), n.getCreatedAt(), n.getUpdatedAt());
        }
    }

    @Getter
    @Setter
    @NoArgsConstructor
    public static class NoticeRequest {
        private String category;
        private String title;
        private String body;
        private Boolean pinned;
        private Boolean published;
        private Boolean popup;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    public static class SettingRequest {
        private String value;
        private String reason;
    }

    @Getter
    @AllArgsConstructor
    public static class SettingItem {
        private String key;
        private String label;
        private String description;
        private String value;
        private String type;        // BOOLEAN | MINUTES
        private Integer min;
        private Integer max;
        private LocalDateTime updatedAt;
    }

    // 회원 목록 — 가계부·자산 내용은 넣지 않음 (관리자도 개인 금융 데이터는 못 봄)
    @Getter
    @AllArgsConstructor
    public static class MemberRow {
        private Long id;
        private String username;
        private String name;
        private String role;
        private LocalDateTime createdAt;
        private LocalDateTime lastLoginAt;
        private LocalDateTime deletedAt;
        private LocalDateTime purgeAt;
    }

    @Getter
    @AllArgsConstructor
    public static class LogRow {
        private Long id;
        private String adminUsername;
        private String action;
        private String target;
        private String detail;
        private String reason;
        private LocalDateTime createdAt;

        public static LogRow from(AdminLog l) {
            return new LogRow(l.getId(), l.getAdminUsername(), l.getAction(), l.getTarget(), l.getDetail(), l.getReason(), l.getCreatedAt());
        }
    }

    @Getter
    @AllArgsConstructor
    public static class MonthCount {
        private String month;   // YYYY-MM
        private long count;
    }

    @Getter
    @AllArgsConstructor
    public static class Dashboard {
        private long totalMembers;       // 탈퇴 유예 제외
        private long newThisMonth;
        private long activeLast7Days;
        private long withdrawnPending;
        private long publishedNotices;
        private List<MonthCount> signups;        // 최근 6개월 가입 (달력 월)
        private Map<String, Long> usage;         // 기능별 전체 기록 수 (회원 구분 없는 합계)
        private List<MemberRow> recentMembers;
        private List<LogRow> recentLogs;
        private PublicConfig config;
    }
}
