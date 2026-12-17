import React, { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';

// 투자 현황 맨 위 시장 지표 5개 (2026-12-17) — 코스피·나스닥·S&P 500·원/달러·미국 10년물
// GET /invest/quotes/market (서버가 네이버 금융을 30초 캐시) → 화면이 보이는 동안 30초마다 다시 부름
// 색: 상승 rose / 하락 blue (한국 증시 관례, 환율·금리도 같은 규칙). 값이 바뀌면 그 칸이 잠깐 깜빡임

type Unit = 'PT' | 'KRW' | 'PCT';
type Indicator = {
  key: string; name: string; value: number; change: number; changeRate: number;
  unit: Unit; marketOpen: boolean; tradedAt: string | null; stale: boolean;
};
type Board = { available: boolean; items: Indicator[]; fetchedAt: string | null };

const POLL_MS = 30_000;
const CARD = 'bg-white dark:bg-dark-card rounded-2xl shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none';

// 지표마다 짧은 부가 설명 — 이름 아래 한 줄
const SUB: Record<string, string> = {
  KOSPI: '한국', NASDAQ: '미국 기술주', SP500: '미국 대표 500', USDKRW: '1달러당 · 하나은행', US10Y: '국채 금리',
};

const fmt = (n: number, digits: number) =>
  n.toLocaleString('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const valueText = (i: Indicator) =>
  i.unit === 'PCT' ? `${fmt(i.value, 3)}%` : i.unit === 'KRW' ? `${fmt(i.value, 2)}원` : fmt(i.value, 2);

const signed = (n: number, digits: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), digits)}`;

// 대비(잘려도 되는 쪽)와 등락률(항상 보이게)을 나눠서 — 좁은 칸에서도 % 는 남음
const changeText = (i: Indicator) => i.unit === 'PCT' ? `${signed(i.change, 3)}%p` : signed(i.change, 2);
const rateText = (i: Indicator) => i.unit === 'PCT' ? null : `${signed(i.changeRate, 2)}%`;

const toneOf = (n: number) =>
  n > 0 ? 'text-rose-500' : n < 0 ? 'text-blue-500' : 'text-slate-400';

// 기준 시각은 한국 시간으로 — 미국 지수도 '오늘 06:15'처럼 (오늘이 아니면 날짜까지)
const timeLabel = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hm = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' });
  const sameDay = d.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }) === new Date().toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
  if (sameDay) return hm;
  const md = d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' });
  return `${md} ${hm}`;
};

const Arrow = ({ n }: { n: number }) => n === 0 ? null : (
  <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
    <path d={n > 0 ? 'M5 1.5 9 8H1z' : 'M5 8.5 1 2h8z'} fill="currentColor" />
  </svg>
);

export const MarketStrip = () => {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  // 값이 바뀐 칸 깜빡임: key → { dir, n } (n이 바뀌면 요소를 다시 그려 애니메이션 재생)
  const [ticks, setTicks] = useState<Record<string, { dir: 1 | -1; n: number }>>({});
  const prev = useRef<Record<string, number>>({});

  const load = useCallback(() => {
    api.get('/invest/quotes/market')
      .then(r => {
        const b = r.data.data as Board;
        const changed: Record<string, 1 | -1> = {};
        b.items.forEach(i => {
          const p = prev.current[i.key];
          if (p !== undefined && p !== i.value) changed[i.key] = i.value > p ? 1 : -1;
          prev.current[i.key] = i.value;
        });
        if (Object.keys(changed).length) {
          setTicks(t => {
            const next = { ...t };
            Object.entries(changed).forEach(([k, dir]) => { next[k] = { dir, n: (t[k]?.n ?? 0) + 1 }; });
            return next;
          });
        }
        setBoard(b);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => { clearInterval(timer); timer = setInterval(load, POLL_MS); };
    const onVisible = () => {
      if (document.hidden) clearInterval(timer);
      else { load(); start(); } // 탭으로 돌아오면 바로 한 번
    };
    load();
    start();
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  if (board && !board.available) return null; // 서버에서 시세 소스를 끈 경우

  const items = board?.items ?? [];
  const anyOpen = items.some(i => i.marketOpen && !i.stale);

  return (
    <section aria-label="시장 지표" className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          시장 지표
          {board && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${anyOpen ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400'}`}>
              <span className={`relative flex h-1.5 w-1.5`}>
                {anyOpen && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />}
                <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${anyOpen ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              </span>
              {anyOpen ? '실시간' : '장 마감'}
            </span>
          )}
        </h2>
        <p className="min-w-0 truncate text-[11px] text-slate-400">
          {failed ? <span className="text-amber-500">연결이 잠시 끊겼어요 · 다시 시도 중</span>
            : board?.fetchedAt ? `네이버 금융 · ${timeLabel(board.fetchedAt)} 갱신 · 30초마다` : '불러오는 중…'}
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5 [&>li:last-child]:col-span-2 sm:[&>li:last-child]:col-span-1">
        {!board && Array.from({ length: 5 }).map((_, k) => (
          <li key={k} className={`${CARD} h-[104px] animate-pulse`} />
        ))}
        {board && items.length === 0 && (
          <li className={`${CARD} col-span-full p-4 text-center text-sm text-slate-400`}>지금은 시장 지표를 불러올 수 없어요.</li>
        )}
        {items.map(i => {
          const tick = ticks[i.key];
          return (
            <li key={i.key} className={`${CARD} relative min-w-0 overflow-hidden`}>
              <div
                key={tick ? `${i.key}-${tick.n}` : i.key}
                className={`h-full p-3 sm:p-3.5 ${tick ? 'animate-tick motion-reduce:animate-none' : ''}`}
                style={tick ? ({ '--tick-color': tick.dir > 0 ? 'rgb(244 63 94 / 0.12)' : 'rgb(59 130 246 / 0.12)' } as React.CSSProperties) : undefined}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-600 dark:text-slate-300">{i.name}</p>
                    <p className="truncate text-[10px] text-slate-400">{SUB[i.key]}</p>
                  </div>
                  <span title={i.marketOpen ? '거래 중' : '거래 시간이 아니에요'}
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${i.marketOpen ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-slate-100 text-slate-400 dark:bg-white/5'}`}>
                    {i.marketOpen ? '장중' : '마감'}
                  </span>
                </div>
                <p className="mt-2 truncate text-lg font-bold tabular-nums tracking-tight text-slate-900 dark:text-dark-text">{valueText(i)}</p>
                <p className={`mt-0.5 flex items-center gap-1 truncate text-xs font-semibold tabular-nums ${toneOf(i.change)}`}>
                  <Arrow n={i.change} />
                  <span className="min-w-0 truncate">{changeText(i)}</span>
                  {rateText(i) && <span className="shrink-0">{rateText(i)}</span>}
                </p>
                <p className="mt-1 truncate text-[10px] text-slate-400">
                  {i.stale ? <span className="text-amber-500">지난 값 · </span> : null}
                  {timeLabel(i.tradedAt)} 기준
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
