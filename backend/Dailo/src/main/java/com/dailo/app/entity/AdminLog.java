package com.dailo.app.entity;

import jakarta.persistence.*;
import lombok.*;

// 관리자 변경 이력 — 회원 FK 없이 아이디 문자열로 남김 (회원 파기와 무관하게 보존)
@Entity
@Table(name = "admin_log")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class AdminLog extends BaseEntity {

    @Column(nullable = false, length = 50)
    private String adminUsername;

    @Column(nullable = false, length = 50)
    private String action;

    @Column(length = 200)
    private String target;

    @Column(length = 500)
    private String detail;

    @Column(length = 500)
    private String reason;
}
