package com.dailo.app.service;

import com.dailo.app.dto.SiteDto;
import com.dailo.app.entity.AdminLog;
import com.dailo.app.entity.Member;
import com.dailo.app.entity.Notice;
import com.dailo.app.repository.AdminLogRepository;
import com.dailo.app.repository.MemberRepository;
import com.dailo.app.repository.NoticeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

// 관리자 페이지 — 권한 확인은 SecurityConfig(/api/admin/** hasRole ADMIN)
// 회원 개인 금융·일기 데이터는 보여주지 않음: 회원 목록은 계정 정보만, 이용 현황은 전체 합계만
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminService {

    private final MemberRepository memberRepository;
    private final NoticeRepository noticeRepository;
    private final AdminLogRepository adminLogRepository;
    private final AppSettingService settingService;
    private final JdbcTemplate jdbc;

    // 기능별 전체 기록 수 — 라벨·테이블 고정 (요청 값으로 SQL 만들지 않음)
    static final LinkedHashMap<String, String> USAGE_TABLES = new LinkedHashMap<>();
    static {
        USAGE_TABLES.put("지출 기록", "daily_expense");
        USAGE_TABLES.put("할 일", "todo_item");
        USAGE_TABLES.put("타임박스", "time_box_block");
        USAGE_TABLES.put("습관 체크", "habit_log");
        USAGE_TABLES.put("러닝", "running_record");
        USAGE_TABLES.put("웨이트", "workout_log");
        USAGE_TABLES.put("투자 체결", "invest_trade");
        USAGE_TABLES.put("투자일기", "invest_diary");
    }

    static final Set<String> CATEGORIES = Set.of("NOTICE", "UPDATE", "EVENT");

    public SiteDto.Dashboard dashboard() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM member WHERE deleted_at IS NULL", Long.class);
        Long newMonth = jdbc.queryForObject("SELECT COUNT(*) FROM member WHERE created_at >= ?", Long.class, monthStart);
        Long active7 = jdbc.queryForObject("SELECT COUNT(*) FROM member WHERE deleted_at IS NULL AND last_login_at >= ?", Long.class, now.minusDays(7));
        Long withdrawn = jdbc.queryForObject("SELECT COUNT(*) FROM member WHERE deleted_at IS NOT NULL", Long.class);
        Long notices = jdbc.queryForObject("SELECT COUNT(*) FROM notice WHERE published = 1", Long.class);

        // 최근 6개월 가입 수 — 빈 달도 0으로 채움
        YearMonth thisMonth = YearMonth.now();
        LocalDateTime from = thisMonth.minusMonths(5).atDay(1).atStartOfDay();
        Map<String, Long> byMonth = new HashMap<>();
        jdbc.query("SELECT DATE_FORMAT(created_at, '%Y-%m') ym, COUNT(*) c FROM member WHERE created_at >= ? GROUP BY ym",
                rs -> { byMonth.put(rs.getString("ym"), rs.getLong("c")); }, from);
        List<SiteDto.MonthCount> signups = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            String ym = thisMonth.minusMonths(i).toString();
            signups.add(new SiteDto.MonthCount(ym, byMonth.getOrDefault(ym, 0L)));
        }

        Map<String, Long> usage = new LinkedHashMap<>();
        USAGE_TABLES.forEach((label, table) -> usage.put(label, jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Long.class)));

        List<SiteDto.MemberRow> recent = memberRepository.findAll(PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "createdAt")))
                .map(this::toRow).getContent();
        List<SiteDto.LogRow> logs = adminLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 5))
                .stream().map(SiteDto.LogRow::from).toList();

        return new SiteDto.Dashboard(n(total), n(newMonth), n(active7), n(withdrawn), n(notices), signups, usage, recent, logs,
                settingService.publicConfig());
    }

    private static long n(Long v) { return v == null ? 0 : v; }

    public List<SiteDto.MemberRow> members(String q, String status) {
        String query = q == null ? "" : q.trim().toLowerCase();
        return memberRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .filter(m -> switch (status == null ? "all" : status) {
                    case "active" -> !m.isWithdrawn();
                    case "withdrawn" -> m.isWithdrawn();
                    case "admin" -> "ADMIN".equals(m.getRole());
                    default -> true;
                })
                .filter(m -> query.isEmpty() || m.getUsername().toLowerCase().contains(query) || m.getName().toLowerCase().contains(query))
                .limit(500)
                .map(this::toRow)
                .toList();
    }

    private SiteDto.MemberRow toRow(Member m) {
        return new SiteDto.MemberRow(m.getId(), m.getUsername(), m.getName(), m.getRole(), m.getCreatedAt(), m.getLastLoginAt(),
                m.getDeletedAt(), m.getDeletedAt() == null ? null : MemberService.purgeAt(m.getDeletedAt()));
    }

    // ── 공지 ──
    public List<SiteDto.NoticeResponse> notices() {
        return noticeRepository.findAllByOrderByPinnedDescCreatedAtDesc().stream().map(SiteDto.NoticeResponse::from).toList();
    }

    @Transactional
    public SiteDto.NoticeResponse createNotice(String admin, SiteDto.NoticeRequest req) {
        Notice n = Notice.builder()
                .category(category(req.getCategory())).title(title(req.getTitle())).body(body(req.getBody()))
                .pinned(Boolean.TRUE.equals(req.getPinned()))
                .published(!Boolean.FALSE.equals(req.getPublished()))
                .popup(Boolean.TRUE.equals(req.getPopup()))
                .author(admin).build();
        noticeRepository.save(n);
        log(admin, "NOTICE_CREATE", "공지 #" + n.getId(), n.getTitle(), null);
        return SiteDto.NoticeResponse.from(n);
    }

    @Transactional
    public SiteDto.NoticeResponse updateNotice(String admin, Long id, SiteDto.NoticeRequest req) {
        Notice n = noticeRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("공지를 찾을 수 없어요."));
        n.update(category(req.getCategory()), title(req.getTitle()), body(req.getBody()),
                Boolean.TRUE.equals(req.getPinned()), !Boolean.FALSE.equals(req.getPublished()), Boolean.TRUE.equals(req.getPopup()));
        log(admin, "NOTICE_UPDATE", "공지 #" + id, n.getTitle(), null);
        return SiteDto.NoticeResponse.from(n);
    }

    @Transactional
    public void deleteNotice(String admin, Long id) {
        Notice n = noticeRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("공지를 찾을 수 없어요."));
        noticeRepository.delete(n);
        log(admin, "NOTICE_DELETE", "공지 #" + id, n.getTitle(), null);
    }

    private static String category(String c) {
        String v = c == null ? "NOTICE" : c.trim().toUpperCase();
        if (!CATEGORIES.contains(v)) throw new IllegalArgumentException("분류는 공지·업데이트·이벤트 중 하나예요.");
        return v;
    }

    private static String title(String t) {
        String v = t == null ? "" : t.trim();
        if (v.isEmpty() || v.length() > 100) throw new IllegalArgumentException("제목은 1~100자로 입력해 주세요.");
        return v;
    }

    private static String body(String b) {
        String v = b == null ? "" : b.trim();
        if (v.isEmpty() || v.length() > 5000) throw new IllegalArgumentException("내용은 1~5000자로 입력해 주세요.");
        return v;
    }

    // ── 설정 ──
    @Transactional
    public void changeSetting(String admin, String key, SiteDto.SettingRequest req) {
        String reason = req.getReason() == null ? "" : req.getReason().trim();
        if (reason.isEmpty() || reason.length() > 500) throw new IllegalArgumentException("변경 사유를 입력해 주세요.");
        AppSettingService.Key k = AppSettingService.Key.of(key);
        String[] changed = settingService.set(k, req.getValue());
        if (changed == null) throw new IllegalArgumentException("지금 값과 같아요.");
        log(admin, "SETTING_CHANGE", k.label, display(k, changed[0]) + " → " + display(k, changed[1]), reason);
    }

    private static String display(AppSettingService.Key k, String v) {
        if ("BOOLEAN".equals(k.type)) return "true".equals(v) ? "ON" : "OFF";
        return v + "분";
    }

    public List<SiteDto.LogRow> logs(int limit) {
        return adminLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, Math.max(1, Math.min(limit, 500))))
                .stream().map(SiteDto.LogRow::from).toList();
    }

    private void log(String admin, String action, String target, String detail, String reason) {
        adminLogRepository.save(AdminLog.builder().adminUsername(admin).action(action)
                .target(cut(target, 200)).detail(cut(detail, 500)).reason(cut(reason, 500)).build());
    }

    private static String cut(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }
}
