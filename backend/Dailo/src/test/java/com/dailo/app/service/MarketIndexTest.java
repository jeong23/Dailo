package com.dailo.app.service;

import com.dailo.app.dto.MarketDto;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

// 응답 JSON은 2026-12-17 실제 네이버 응답에서 필요한 필드만 남긴 것
class MarketIndexTest {

    private final ObjectMapper mapper = new ObjectMapper();

    private static MarketIndexClient.Spec spec(String key) {
        return MarketIndexClient.SPECS.stream().filter(s -> s.key().equals(key)).findFirst().orElseThrow();
    }

    @Test
    void 지수_폴링_응답_파싱() throws Exception {
        String body = """
                {"pollingInterval":70000,"datas":[{"itemCode":"KOSPI","closePrice":"5,153.66","compareToPreviousClosePrice":"113.97",
                "compareToPreviousPrice":{"code":"2","text":"상승","name":"RISING"},"fluctuationsRatio":"2.26",
                "marketStatus":"CLOSE","localTradedAt":"2026-12-17T16:15:00+09:00"}]}""";

        MarketDto.Indicator v = MarketIndexClient.parse(mapper, spec("KOSPI"), body);

        assertThat(v.value()).isEqualTo(5153.66, within(0.001));
        assertThat(v.change()).isEqualTo(113.97, within(0.001));
        assertThat(v.changeRate()).isEqualTo(2.26, within(0.001));
        assertThat(v.marketOpen()).isFalse();
        assertThat(v.unit()).isEqualTo("PT");
        assertThat(v.tradedAt()).isEqualTo("2026-12-17T16:15:00+09:00");
    }

    @Test
    void 하락이면_대비와_등락률이_음수() throws Exception {
        String body = """
                {"datas":[{"closePrice":"23,448.50","compareToPreviousClosePrice":"342.07",
                "compareToPreviousPrice":{"code":"5","text":"하락"},"fluctuationsRatio":"1.48","marketStatus":"OPEN"}]}""";

        MarketDto.Indicator v = MarketIndexClient.parse(mapper, spec("NASDAQ"), body);

        assertThat(v.change()).isEqualTo(-342.07, within(0.001));
        assertThat(v.changeRate()).isEqualTo(-1.48, within(0.001));
        assertThat(v.marketOpen()).isTrue();
    }

    @Test
    void 환율_front_api_파싱_부호_있는_값도_코드로_통일() throws Exception {
        String body = """
                {"isSuccess":true,"result":{"closePrice":"1,347.90","fluctuations":"-8.60","fluctuationsRatio":"-0.63",
                "fluctuationsType":{"code":"5","text":"하락"},"marketStatus":"OPEN","localTradedAt":"2026-12-17T17:18:13+09:00"}}""";

        MarketDto.Indicator v = MarketIndexClient.parse(mapper, spec("USDKRW"), body);

        assertThat(v.value()).isEqualTo(1347.90, within(0.001));
        assertThat(v.change()).isEqualTo(-8.60, within(0.001));
        assertThat(v.changeRate()).isEqualTo(-0.63, within(0.001));
        assertThat(v.unit()).isEqualTo("KRW");
    }

    @Test
    void 국채금리_파싱() throws Exception {
        String body = """
                {"isSuccess":true,"result":{"closePrice":"4.9330","fluctuations":"0.0380","fluctuationsRatio":"0.78",
                "fluctuationsType":{"code":"2"},"marketStatus":"OPEN","localTradedAt":"2026-12-17T03:19:10-05:00"}}""";

        MarketDto.Indicator v = MarketIndexClient.parse(mapper, spec("US10Y"), body);

        assertThat(v.value()).isEqualTo(4.933, within(0.0001));
        assertThat(v.change()).isEqualTo(0.038, within(0.0001));
        assertThat(v.unit()).isEqualTo("PCT");
    }

    @Test
    void 형식이_바뀌어_값이_없으면_null() throws Exception {
        assertThat(MarketIndexClient.parse(mapper, spec("KOSPI"), "{\"datas\":[]}")).isNull();
        assertThat(MarketIndexClient.parse(mapper, spec("USDKRW"), "{\"isSuccess\":false}")).isNull();
    }

    @Test
    void 조회_실패한_지표는_이전_값을_stale로_유지() {
        MarketIndexService service = new MarketIndexService(new MarketIndexClient(mapper, true));
        MarketDto.Indicator kospi = new MarketDto.Indicator("KOSPI", "코스피", 5000, 10, 0.2, "PT", true, null, false);
        MarketDto.Indicator kospi2 = new MarketDto.Indicator("KOSPI", "코스피", 5100, 110, 2.2, "PT", true, null, false);

        service.merge(Map.of("KOSPI", kospi));
        service.merge(Map.of()); // 이번엔 실패

        MarketDto.Indicator kept = service.lastOf("KOSPI");
        assertThat(kept.value()).isEqualTo(5000);
        assertThat(kept.stale()).isTrue();

        service.merge(Map.of("KOSPI", kospi2)); // 다시 성공하면 stale 풀림
        assertThat(service.lastOf("KOSPI").stale()).isFalse();
        assertThat(service.lastOf("KOSPI").value()).isEqualTo(5100);
    }
}
