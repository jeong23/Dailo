package com.dailo.app.service;

import com.dailo.app.dto.MarketDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * 시장 지표 5개(코스피·나스닥·S&P 500·원/달러·미국 10년물) — 네이버 금융 (2026-12-17).
 * 지수는 polling.finance.naver.com 실시간 폴링 API, 환율·국채는 m.stock.naver.com front-api.
 * NaverQuoteClient와 같이 공식 API가 아니라 형식이 바뀌면 그 지표만 실패 → 서비스가 마지막 값(stale)을 보여줌.
 */
@Component
public class MarketIndexClient {

    enum Kind { POLLING, FRONT }

    record Spec(String key, String name, String unit, Kind kind, String url) {
    }

    // 화면 순서 그대로
    static final List<Spec> SPECS = List.of(
            new Spec("KOSPI", "코스피", "PT", Kind.POLLING, "https://polling.finance.naver.com/api/realtime/domestic/index/KOSPI"),
            new Spec("NASDAQ", "나스닥", "PT", Kind.POLLING, "https://polling.finance.naver.com/api/realtime/worldstock/index/.IXIC"),
            new Spec("SP500", "S&P 500", "PT", Kind.POLLING, "https://polling.finance.naver.com/api/realtime/worldstock/index/.INX"),
            new Spec("USDKRW", "원/달러 환율", "KRW", Kind.FRONT, "https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW"),
            new Spec("US10Y", "미국 10년물", "PCT", Kind.FRONT, "https://m.stock.naver.com/front-api/marketIndex/productDetail?category=bond&reutersCode=US10YT=RR")
    );

    private final ObjectMapper mapper;
    private final boolean enabled;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public MarketIndexClient(ObjectMapper mapper, @Value("${quote.naver.enabled:true}") boolean enabled) {
        this.mapper = mapper;
        this.enabled = enabled;
    }

    public boolean isEnabled() {
        return enabled;
    }

    /** 5개를 동시에 조회. 실패한 지표는 결과에서 빠짐(키 없음) — 예외 안 던짐 */
    public Map<String, MarketDto.Indicator> fetchAll() {
        Map<String, CompletableFuture<MarketDto.Indicator>> futures = new LinkedHashMap<>();
        for (Spec s : SPECS) {
            HttpRequest req = HttpRequest.newBuilder(URI.create(s.url()))
                    .timeout(Duration.ofSeconds(8))
                    .header("User-Agent", "Mozilla/5.0 (Dailo personal dashboard)")
                    .GET().build();
            futures.put(s.key(), http.sendAsync(req, HttpResponse.BodyHandlers.ofString())
                    .thenApply(res -> {
                        if (res.statusCode() != 200) return null;
                        try {
                            return parse(mapper, s, res.body());
                        } catch (IOException e) {
                            return null;
                        }
                    })
                    .exceptionally(e -> null));
        }
        Map<String, MarketDto.Indicator> out = new LinkedHashMap<>();
        futures.forEach((key, f) -> {
            MarketDto.Indicator v = f.join();
            if (v != null) out.put(key, v);
        });
        return out;
    }

    /** 응답 → 지표. 값이 없거나 0이면 null. 부호는 등락 코드(1·2 상승 / 4·5 하락)로 통일 */
    static MarketDto.Indicator parse(ObjectMapper mapper, Spec s, String body) throws IOException {
        JsonNode root = mapper.readTree(body);
        JsonNode d;
        String changeField;
        String signCode;
        if (s.kind() == Kind.POLLING) {
            d = root.path("datas").path(0);
            changeField = "compareToPreviousClosePrice";
            signCode = d.path("compareToPreviousPrice").path("code").asText("");
        } else {
            d = root.path("result");
            changeField = "fluctuations";
            signCode = d.path("fluctuationsType").path("code").asText("");
        }
        double value = number(d.path("closePrice").asText("")).doubleValue();
        if (value <= 0) return null;
        int sign = KisMessageParser.signOf(signCode);
        double change = number(d.path(changeField).asText("")).abs().doubleValue() * sign;
        double rate = number(d.path("fluctuationsRatio").asText("")).abs().doubleValue() * sign;
        boolean open = "OPEN".equals(d.path("marketStatus").asText(""));
        String tradedAt = d.path("localTradedAt").asText(null);
        return new MarketDto.Indicator(s.key(), s.name(), value, change, rate, s.unit(), open, tradedAt, false);
    }

    private static BigDecimal number(String raw) {
        try {
            return new BigDecimal(raw.replace(",", "").trim());
        } catch (NumberFormatException e) {
            return BigDecimal.ZERO;
        }
    }
}
