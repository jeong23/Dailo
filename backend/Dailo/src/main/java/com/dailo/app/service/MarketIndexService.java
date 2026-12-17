package com.dailo.app.service;

import com.dailo.app.dto.MarketDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 시장 지표 — 모든 회원이 같은 값이라 서버에서 30초 캐시를 공유 (회원 수만큼 네이버를 부르지 않게).
 * 조회에 실패한 지표는 마지막으로 받은 값을 stale=true로 계속 보여줌.
 */
@Service
@RequiredArgsConstructor
public class MarketIndexService {

    static final long CACHE_MS = 30_000;

    private final MarketIndexClient client;

    private final Map<String, MarketDto.Indicator> last = new LinkedHashMap<>();
    private long fetchedAtMs = 0;
    private String fetchedAt = null;

    public synchronized MarketDto.Board board() {
        if (!client.isEnabled()) return new MarketDto.Board(false, List.of(), null);
        long now = System.currentTimeMillis();
        if (now - fetchedAtMs >= CACHE_MS) {
            merge(client.fetchAll());
            fetchedAtMs = now;
            fetchedAt = OffsetDateTime.now(ZoneId.of("Asia/Seoul")).withNano(0).toString();
        }
        List<MarketDto.Indicator> items = new ArrayList<>();
        for (MarketIndexClient.Spec s : MarketIndexClient.SPECS) {
            MarketDto.Indicator v = last.get(s.key());
            if (v != null) items.add(v);
        }
        return new MarketDto.Board(true, items, fetchedAt);
    }

    MarketDto.Indicator lastOf(String key) {
        return last.get(key);
    }

    /** 이번에 받은 건 새 값으로, 못 받은 건 이전 값을 stale로 */
    void merge(Map<String, MarketDto.Indicator> fresh) {
        for (MarketIndexClient.Spec s : MarketIndexClient.SPECS) {
            MarketDto.Indicator v = fresh.get(s.key());
            if (v != null) last.put(s.key(), v);
            else last.computeIfPresent(s.key(), (k, old) -> old.asStale());
        }
    }
}
