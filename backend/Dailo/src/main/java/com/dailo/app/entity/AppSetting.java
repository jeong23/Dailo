package com.dailo.app.entity;

import jakarta.persistence.*;
import lombok.*;

// 서비스 설정 한 줄 — 키는 AppSettingService.Key가 단일 소스
@Entity
@Table(name = "app_setting")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class AppSetting extends BaseEntity {

    @Column(name = "setting_key", nullable = false, unique = true, length = 50)
    private String settingKey;

    @Column(name = "setting_value", nullable = false, length = 500)
    private String settingValue;

    public void change(String value) {
        this.settingValue = value;
    }
}
