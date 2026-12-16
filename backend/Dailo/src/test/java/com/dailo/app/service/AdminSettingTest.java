package com.dailo.app.service;

import com.dailo.app.dto.SiteDto;
import com.dailo.app.entity.AdminLog;
import com.dailo.app.entity.AppSetting;
import com.dailo.app.repository.AdminLogRepository;
import com.dailo.app.repository.AppSettingRepository;
import com.dailo.app.repository.MemberRepository;
import com.dailo.app.repository.NoticeRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

// 관리자 기능 설정 — 자동 로그아웃 5~60분, 사유 필수, 바꾸면 변경 이력
class AdminSettingTest {

    private final AppSettingRepository settings = mock(AppSettingRepository.class);
    private final AdminLogRepository logs = mock(AdminLogRepository.class);
    private final AppSettingService settingService = new AppSettingService(settings);
    private final AdminService admin = new AdminService(mock(MemberRepository.class), mock(NoticeRepository.class), logs, settingService, mock(JdbcTemplate.class));

    private static SiteDto.SettingRequest req(String value, String reason) {
        SiteDto.SettingRequest r = new SiteDto.SettingRequest();
        r.setValue(value);
        r.setReason(reason);
        return r;
    }

    @Test
    void 값이_없으면_기본값_60분_가입_허용() {
        when(settings.findBySettingKey(any())).thenReturn(Optional.empty());
        assertThat(settingService.idleMinutes()).isEqualTo(60);
        assertThat(settingService.signupOpen()).isTrue();
    }

    @Test
    void 자동_로그아웃은_5에서_60분만() {
        when(settings.findBySettingKey(any())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> admin.changeSetting("root", "idle_minutes", req("4", "테스트"))).hasMessageContaining("5~60");
        assertThatThrownBy(() -> admin.changeSetting("root", "idle_minutes", req("61", "테스트"))).hasMessageContaining("5~60");
        assertThatThrownBy(() -> admin.changeSetting("root", "idle_minutes", req("abc", "테스트"))).hasMessageContaining("숫자");
        verify(settings, never()).save(any());
    }

    @Test
    void 사유가_없으면_저장_안_함() {
        assertThatThrownBy(() -> admin.changeSetting("root", "idle_minutes", req("30", "  "))).hasMessageContaining("사유");
        verify(settings, never()).save(any());
    }

    @Test
    void 없는_설정_키는_거부() {
        assertThatThrownBy(() -> admin.changeSetting("root", "jwt_secret", req("x", "테스트"))).hasMessageContaining("없는 설정");
    }

    @Test
    void 바꾸면_저장하고_이력에_이전값_새값_사유() {
        when(settings.findBySettingKey("idle_minutes")).thenReturn(Optional.empty());
        admin.changeSetting("root", "idle_minutes", req(" 30 ", "공용 PC 사용이 많아서"));

        ArgumentCaptor<AppSetting> saved = ArgumentCaptor.forClass(AppSetting.class);
        verify(settings).save(saved.capture());
        assertThat(saved.getValue().getSettingValue()).isEqualTo("30");

        ArgumentCaptor<AdminLog> log = ArgumentCaptor.forClass(AdminLog.class);
        verify(logs).save(log.capture());
        assertThat(log.getValue().getDetail()).isEqualTo("60분 → 30분");
        assertThat(log.getValue().getReason()).isEqualTo("공용 PC 사용이 많아서");
        assertThat(log.getValue().getAdminUsername()).isEqualTo("root");
    }

    @Test
    void 지금_값과_같으면_거부() {
        when(settings.findBySettingKey("signup_open")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> admin.changeSetting("root", "signup_open", req("true", "테스트"))).hasMessageContaining("같아요");
        verify(logs, never()).save(any());
    }
}
