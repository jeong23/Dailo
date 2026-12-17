package com.dailo.app.dto;

import java.util.List;

public class MarketDto {

    /**
     * 시장 지표 1개 — value/change/changeRate는 전일 대비 부호 포함.
     * unit: PT(지수) / KRW(환율, 원) / PCT(금리, % — change는 %p)
     * marketOpen: 네이버 marketStatus == OPEN, tradedAt: 기준 시각(현지 시간대 오프셋 포함 ISO)
     * stale: 이번 조회에 실패해서 마지막으로 받은 값을 그대로 보여주는 중
     */
    public record Indicator(String key, String name, double value, double change, double changeRate,
                            String unit, boolean marketOpen, String tradedAt, boolean stale) {
        public Indicator asStale() {
            return new Indicator(key, name, value, change, changeRate, unit, marketOpen, tradedAt, true);
        }
    }

    /** GET /api/invest/market — available=false면 시세 소스 꺼짐(quote.naver.enabled=false) */
    public record Board(boolean available, List<Indicator> items, String fetchedAt) {
    }
}
