package com.dailo.app.entity;

import jakarta.persistence.*;
import lombok.*;

// 공지사항 — 홈페이지 '소식' + 앱 안 팝업(popup). 회원 소유 아님 (author는 관리자 아이디 문자열)
@Entity
@Table(name = "notice")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Notice extends BaseEntity {

    @Column(nullable = false, length = 20)
    private String category;   // NOTICE | UPDATE | EVENT

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(nullable = false)
    private Boolean pinned;

    @Column(nullable = false)
    private Boolean published;

    @Column(nullable = false)
    private Boolean popup;

    @Column(length = 50)
    private String author;

    public void update(String category, String title, String body, boolean pinned, boolean published, boolean popup) {
        this.category = category;
        this.title = title;
        this.body = body;
        this.pinned = pinned;
        this.published = published;
        this.popup = popup;
    }
}
