package com.dailo.app.service;

import com.dailo.app.dto.SiteDto;
import com.dailo.app.entity.AppSetting;
import com.dailo.app.repository.AppSettingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

// 관리자가 바꾸는 서비스 설정 — 값이 DB에 없으면 Key의 기본값
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AppSettingService {

    // 자동 로그아웃 상한 60분 = 서버 토큰 수명(JwtUtil.EXPIRATION_MS 1시간). 더 길면 쉬는 중에 토큰이 먼저 끝나 '만료'로 끊김
    public enum Key {
        IDLE_MINUTES("idle_minutes", "자동 로그아웃 시간",
                "아무 조작이 없으면 로그아웃할 때까지의 시간. 끝나기 전에 남은 시간 안내 창이 뜹니다.", "MINUTES", "60", 5, 60),
        SIGNUP_OPEN("signup_open", "회원가입 받기",
                "끄면 홈페이지·로그인 화면에서 가입 버튼이 '가입 일시 중단'으로 바뀌고, 가입 요청도 막습니다.", "BOOLEAN", "true", null, null);

        public final String dbKey, label, description, type, defaultValue;
        public final Integer min, max;

        Key(String dbKey, String label, String description, String type, String defaultValue, Integer min, Integer max) {
            this.dbKey = dbKey; this.label = label; this.description = description; this.type = type;
            this.defaultValue = defaultValue; this.min = min; this.max = max;
        }

        public static Key of(String dbKey) {
            return Arrays.stream(values()).filter(k -> k.dbKey.equals(dbKey)).findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("없는 설정이에요: " + dbKey));
        }

        // 요청 값 검증 + 정규화 — 통과 못 하면 400
        String normalize(String raw) {
            String v = raw == null ? "" : raw.trim();
            if ("BOOLEAN".equals(type)) {
                if (!v.equals("true") && !v.equals("false")) throw new IllegalArgumentException("켜기/끄기 값이 올바르지 않아요.");
                return v;
            }
            int n;
            try { n = Integer.parseInt(v); } catch (NumberFormatException e) { throw new IllegalArgumentException("숫자로 입력해 주세요."); }
            if (n < min || n > max) throw new IllegalArgumentException(min + "~" + max + " 사이로 입력해 주세요.");
            return String.valueOf(n);
        }
    }

    private final AppSettingRepository repository;

    public String get(Key key) {
        return repository.findBySettingKey(key.dbKey).map(AppSetting::getSettingValue).orElse(key.defaultValue);
    }

    public int idleMinutes() {
        try {
            int n = Integer.parseInt(get(Key.IDLE_MINUTES));
            return Math.max(Key.IDLE_MINUTES.min, Math.min(Key.IDLE_MINUTES.max, n));
        } catch (NumberFormatException e) {
            return Integer.parseInt(Key.IDLE_MINUTES.defaultValue);
        }
    }

    public boolean signupOpen() {
        return !"false".equals(get(Key.SIGNUP_OPEN));
    }

    public SiteDto.PublicConfig publicConfig() {
        return new SiteDto.PublicConfig(idleMinutes(), signupOpen());
    }

    public List<SiteDto.SettingItem> list() {
        return Arrays.stream(Key.values()).map(k -> {
            var row = repository.findBySettingKey(k.dbKey);
            LocalDateTime updated = row.map(AppSetting::getUpdatedAt).orElse(null);
            return new SiteDto.SettingItem(k.dbKey, k.label, k.description, row.map(AppSetting::getSettingValue).orElse(k.defaultValue),
                    k.type, k.min, k.max, updated);
        }).toList();
    }

    // 바뀐 경우 [이전 값, 새 값], 같으면 null
    @Transactional
    public String[] set(Key key, String raw) {
        String value = key.normalize(raw);
        AppSetting row = repository.findBySettingKey(key.dbKey).orElse(null);
        String before = row == null ? key.defaultValue : row.getSettingValue();
        if (before.equals(value)) return null;
        if (row == null) repository.save(AppSetting.builder().settingKey(key.dbKey).settingValue(value).build());
        else row.change(value);
        return new String[]{before, value};
    }
}
