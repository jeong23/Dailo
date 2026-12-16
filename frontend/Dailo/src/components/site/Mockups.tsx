import { useEffect, useState } from 'react';

// 대표 홈페이지에 넣는 '화면 미리보기' — 이미지 대신 실제 앱 디자인 규칙(카드·배지·색)으로 그린 가짜 화면
// 숫자는 예시 값. 실제 회원 데이터는 쓰지 않음

const won = (n: number) => n.toLocaleString('ko-KR');

// ── 히어로: 폰 안의 대시보드 + 떠 있는 카드 ─────────────────────────
export const HeroPhoneMock = () => (
  <div className="relative mx-auto w-[260px] sm:w-[290px]" aria-hidden>
    {/* 폰 */}
    <div className="relative rounded-[2.6rem] bg-slate-900 p-2.5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      <div className="absolute left-1/2 top-3.5 -translate-x-1/2 h-5 w-20 rounded-full bg-black z-10" />
      <div className="rounded-[2.1rem] bg-slate-50 overflow-hidden">
        <div className="px-4 pt-10 pb-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-medium">12월 정산 · 11.25 ~ 12.24</p>
              <p className="text-[15px] font-bold text-slate-900">12월 예산 현황</p>
            </div>
            <span className="rounded-full bg-primary-50 text-primary-600 text-[10px] font-semibold px-2 py-0.5">D-8</span>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-primary-600 to-primary-800 p-3.5 text-white shadow-lg shadow-primary-600/30">
            <p className="text-[10px] text-white/70">이번 달 쓸 수 있는 돈</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">1,842,000원</p>
            <div className="mt-2.5 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full w-[62%] rounded-full bg-white" />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-white/80">
              <span>생활비 62% 사용</span><span>남은 698,000원</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-[0_1px_8px_rgba(0,0,0,0.06)]">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-semibold text-slate-700">이번 주 지출</p>
              <p className="text-[10px] text-slate-400">일 평균 41,200원</p>
            </div>
            <div className="flex items-end gap-1.5 h-14">
              {[38, 64, 22, 80, 46, 30, 58].map((h, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className={`w-full rounded-md ${i === 3 ? 'bg-rose-400' : 'bg-primary-200'}`} style={{ height: `${h}%` }} />
                  <span className="text-[8px] text-slate-400">{'월화수목금토일'[i]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50 px-3 py-2.5 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center">₩</span>
            <p className="text-[11px] text-emerald-800 leading-tight">
              이 속도면 월말 <b>예산 안</b>이에요<br />남은 날 하루 <b className="tabular-nums">32,400원</b>
            </p>
          </div>
        </div>
      </div>
    </div>

    {/* 떠 있는 카드 — 플래너 */}
    <div className="absolute -left-10 sm:-left-24 top-48 w-44 rounded-2xl bg-white p-3 shadow-2xl motion-safe:animate-[float_6s_ease-in-out_infinite]">
      <p className="text-[10px] font-semibold text-slate-400 mb-1.5">오늘의 Big 3</p>
      {[['운동 40분', true], ['보고서 마감', true], ['책 20쪽', false]].map(([t, done], i) => (
        <div key={i} className="flex items-center gap-2 py-1">
          <span className={`w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${done ? 'bg-emerald-500 text-white' : 'border-2 border-rose-400 text-rose-500'}`}>{i + 1}</span>
          <span className={`text-[11px] ${done ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}>{t}</span>
        </div>
      ))}
    </div>

    {/* 떠 있는 카드 — 러닝 */}
    <div className="absolute -right-12 sm:-right-20 bottom-20 w-40 rounded-2xl bg-slate-900 text-white p-3 shadow-2xl ring-1 ring-white/10 motion-safe:animate-[float_7s_ease-in-out_1s_infinite]">
      <p className="text-[10px] text-slate-400">오늘 러닝</p>
      <p className="text-2xl font-bold tabular-nums">5.2<span className="text-xs font-medium text-slate-400 ml-0.5">km</span></p>
      <div className="flex justify-between text-[10px] text-slate-300 mt-1">
        <span>32:14</span><span>6'12''/km</span>
      </div>
    </div>
  </div>
);

// ── 기능 탭: 가계부 ──────────────────────────────────────────
export const LedgerMock = () => {
  const cats = [
    { name: '식비', v: 412000, c: '#3b82f6' },
    { name: '교통', v: 128000, c: '#10b981' },
    { name: '쇼핑', v: 236000, c: '#f59e0b' },
    { name: '문화', v: 94000, c: '#8b5cf6' },
  ];
  const total = cats.reduce((s, c) => s + c.v, 0);
  let acc = 0;
  const grad = cats.map(c => { const s = acc; acc += (c.v / total) * 100; return `${c.c} ${s}% ${acc}%`; }).join(', ');
  return (
    <div className="grid sm:grid-cols-[auto_1fr] gap-5 items-center">
      <div className="relative w-40 h-40 mx-auto rounded-full" style={{ background: `conic-gradient(${grad})` }}>
        <div className="absolute inset-5 rounded-full bg-white dark:bg-slate-900 flex flex-col items-center justify-center">
          <span className="text-[11px] text-slate-400">12월 지출</span>
          <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">{won(total)}</span>
        </div>
      </div>
      <ul className="space-y-2 min-w-0">
        {cats.map(c => (
          <li key={c.name} className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-white/5 px-3 py-2.5">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.c }} />
            <span className="text-sm text-slate-700 dark:text-slate-200 flex-1 min-w-0 truncate">{c.name}</span>
            <span className="text-xs text-slate-400 tabular-nums">{Math.round((c.v / total) * 100)}%</span>
            <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{won(c.v)}원</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

// ── 기능 탭: 자산·투자 ───────────────────────────────────────
export const InvestMock = () => {
  const themes = [
    { name: '미국 지수', now: 44, goal: 40, c: 'bg-primary-500' },
    { name: 'AI', now: 18, goal: 20, c: 'bg-violet-500' },
    { name: '원자재', now: 9, goal: 15, c: 'bg-amber-500' },
    { name: '국내 지수', now: 19, goal: 15, c: 'bg-emerald-500' },
    { name: '현금성', now: 10, goal: 10, c: 'bg-slate-400' },
  ];
  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        {themes.map(t => (
          <div key={t.name}>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-200">{t.name}</span>
              <span className="tabular-nums text-slate-400">지금 {t.now}% · 목표 {t.goal}%</span>
            </div>
            <div className="relative h-2.5 rounded-full bg-slate-100 dark:bg-white/10">
              <div className={`h-full rounded-full ${t.c}`} style={{ width: `${t.now * 2}%` }} />
              <div className="absolute -top-1 w-0.5 bg-slate-900 dark:bg-white rounded" style={{ left: `${t.goal * 2}%`, height: 18 }} title="목표" />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-100 dark:border-white/10 p-3.5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">이번 달 할 일</p>
        {[
          { side: '매수', name: '원자재 ETF', q: '4주', cls: 'text-rose-500 bg-rose-50 dark:bg-rose-500/10' },
          { side: '매수', name: 'AI 반도체 ETF', q: '2주', cls: 'text-rose-500 bg-rose-50 dark:bg-rose-500/10' },
          { side: '매도', name: '미국 S&P500 ETF', q: '1주', cls: 'text-blue-500 bg-blue-50 dark:bg-blue-500/10' },
        ].map((a, i) => (
          <div key={i} className="flex items-center gap-2 py-1.5">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${a.cls}`}>{a.side}</span>
            <span className="text-sm text-slate-700 dark:text-slate-200 flex-1 min-w-0 truncate">{a.name}</span>
            <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{a.q}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── 기능 탭: 플래너 ─────────────────────────────────────────
export const PlannerMock = () => {
  const hours = ['07', '08', '09', '10', '11', '12'];
  const blocks: Record<string, { t: string; s: 'done' | 'todo' } | undefined> = {
    '07': { t: '러닝 5km', s: 'done' },
    '09': { t: '기획서 초안', s: 'done' },
    '10': { t: '기획서 초안', s: 'done' },
    '12': { t: '점심 · 산책', s: 'todo' },
  };
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="space-y-3">
        <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-3.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Big 3</p>
          {[['기획서 초안 끝내기', true], ['러닝 5km', true], ['가계부 정리', false]].map(([t, d], i) => (
            <div key={i} className={`flex items-center gap-2 rounded-xl px-2.5 py-2 mb-1.5 last:mb-0 ${d ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-rose-50 dark:bg-rose-500/10'}`}>
              <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${d ? 'bg-emerald-500 text-white' : 'border-2 border-rose-400 text-rose-500'}`}>{i + 1}</span>
              <span className={`text-sm ${d ? 'line-through text-emerald-700/70 dark:text-emerald-300/70' : 'text-rose-700 dark:text-rose-300 font-medium'}`}>{t}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-3.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Brain Dump</p>
          {['세탁소 들르기', '엄마 생일 선물', '치과 예약'].map(t => (
            <p key={t} className="text-sm text-slate-600 dark:text-slate-300 py-1 flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-md border-2 border-slate-300 dark:border-slate-600" />{t}
            </p>
          ))}
        </div>
      </div>
      <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-3.5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Time Box</p>
        <div className="grid grid-cols-[32px_1fr] gap-y-1.5 gap-x-2">
          {hours.map(h => {
            const b = blocks[h];
            return (
              <div key={h} className="contents">
                <span className="text-[11px] tabular-nums text-slate-400 leading-8">{h}</span>
                <div className={`h-8 rounded-lg px-2 flex items-center text-xs truncate ${
                  !b ? 'border border-dashed border-slate-200 dark:border-white/10'
                    : b.s === 'done' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-500/40'
                    : 'bg-rose-50 text-rose-700 border border-rose-300 dark:bg-rose-500/10 dark:text-rose-200 dark:border-rose-500/40'
                }`}>{b?.t}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ── 기능 탭: 운동·습관 ───────────────────────────────────────
export const FitnessMock = () => {
  // 5주 × 7일 습관 체크 (예시 패턴)
  const grid = Array.from({ length: 35 }, (_, i) => ((i * 7 + 3) % 5 !== 0 && i % 9 !== 4 ? 1 : 0) as number);
  const runs = [3.1, 0, 5.2, 4.0, 0, 7.8, 5.0];
  const max = Math.max(...runs);
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">💧 물 2L 마시기</p>
          <span className="rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300 text-[11px] font-semibold px-2 py-0.5">🔥 12일 연속</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {grid.map((v, i) => (
            <div key={i} className={`aspect-square rounded-md ${v ? 'bg-emerald-400 dark:bg-emerald-500' : 'bg-slate-200 dark:bg-white/10'}`} style={v ? { opacity: 0.55 + ((i % 4) * 0.15) } : undefined} />
          ))}
        </div>
      </div>
      <div className="rounded-2xl bg-slate-900 text-white p-3.5">
        <p className="text-xs text-slate-400">이번 주 러닝</p>
        <p className="text-3xl font-bold tabular-nums mt-0.5">{runs.reduce((a, b) => a + b, 0).toFixed(1)}<span className="text-sm text-slate-400 ml-1">km</span></p>
        <div className="flex items-end gap-1.5 h-20 mt-3">
          {runs.map((r, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className={`w-full rounded ${r ? 'bg-gradient-to-t from-primary-600 to-primary-400' : 'bg-white/10'}`} style={{ height: r ? `${(r / max) * 100}%` : 4 }} />
              <span className="text-[9px] text-slate-500">{'월화수목금토일'[i]}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs">
          <span className="text-slate-300">벤치프레스 최고 1RM</span>
          <span className="font-bold tabular-nums">82.5kg <span className="text-rose-400">▲2.5</span></span>
        </div>
      </div>
    </div>
  );
};

// ── 안심 설계: 자동 로그아웃 미니 화면 (남은 시간이 실제로 줄어듦) ─────────
export const IdleLogoutMock = ({ idleMinutes }: { idleMinutes: number }) => {
  const START = 5 * 60 - 1;
  const [sec, setSec] = useState(START);
  useEffect(() => {
    const t = setInterval(() => setSec(s => (s <= 240 ? START : s - 1)), 1000);
    return () => clearInterval(t);
  }, [START]);
  const pct = sec / (5 * 60);
  const R = 26, C = 2 * Math.PI * R;
  return (
    <div className="relative rounded-2xl bg-slate-800/60 p-4 overflow-hidden" aria-hidden>
      {/* 흐린 앱 화면 */}
      <div className="space-y-2 blur-[2px] opacity-50">
        <div className="h-3 w-24 rounded bg-white/30" />
        <div className="h-14 rounded-xl bg-primary-500/40" />
        <div className="grid grid-cols-2 gap-2"><div className="h-10 rounded-xl bg-white/15" /><div className="h-10 rounded-xl bg-white/15" /></div>
      </div>
      {/* 시트 */}
      <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white text-center p-4 shadow-2xl">
        <div className="relative w-16 h-16 mx-auto">
          <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
            <circle cx="32" cy="32" r={R} fill="none" stroke="#fee2e2" strokeWidth="5" />
            <circle cx="32" cy="32" r={R} fill="none" stroke="#f43f5e" strokeWidth="5" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - pct)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-rose-500">
            {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
          </span>
        </div>
        <p className="mt-2 text-sm font-bold text-slate-900">곧 자동 로그아웃돼요</p>
        <p className="text-[11px] text-slate-500 mt-0.5">{idleMinutes}분 동안 사용하지 않으면 로그아웃돼요.</p>
        <div className="mt-3 flex gap-2">
          <span className="flex-1 rounded-lg border border-slate-200 py-1.5 text-[11px] text-slate-500">로그아웃</span>
          <span className="flex-1 rounded-lg bg-primary-600 py-1.5 text-[11px] font-bold text-white">계속 사용하기</span>
        </div>
      </div>
      <div className="h-36" />
    </div>
  );
};

export const ExportMock = () => (
  <div className="rounded-2xl bg-slate-800/60 p-4" aria-hidden>
    <div className="flex items-center gap-3">
      <div className="w-11 h-12 rounded-lg bg-amber-400/90 relative flex items-end justify-center pb-1 text-[9px] font-black text-amber-950">
        ZIP<span className="absolute top-0 right-0 w-3 h-3 bg-amber-200 rounded-bl-md" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white truncate">dailo-export-2026-12.zip</p>
        <p className="text-[11px] text-slate-400">CSV 7개 · 엑셀에서 바로 열려요</p>
      </div>
    </div>
    <ul className="mt-3 space-y-1.5">
      {[['가계부 (지출·수입)', '1,284행'], ['자산 · 투자', '312행'], ['플래너', '2,031행'], ['운동 · 습관', '688행']].map(([n, r]) => (
        <li key={n} className="flex items-center gap-2 text-xs">
          <span className="w-4 h-4 rounded bg-emerald-500 text-white flex items-center justify-center text-[10px]">✓</span>
          <span className="text-slate-200 flex-1">{n}</span>
          <span className="text-slate-500 tabular-nums">{r}</span>
        </li>
      ))}
    </ul>
  </div>
);

export const WithdrawMock = () => (
  <div className="rounded-2xl bg-slate-800/60 p-4" aria-hidden>
    <div className="relative pl-6 space-y-4">
      <span className="absolute left-[7px] top-1.5 bottom-1.5 w-0.5 bg-gradient-to-b from-rose-400 via-amber-400 to-slate-600" />
      {[
        { d: 'D-day', t: '탈퇴 신청', s: '바로 로그인 차단, 데이터는 그대로', c: 'bg-rose-400' },
        { d: 'D+1 ~ 29', t: '마음이 바뀌면', s: '다시 로그인 → 계정 복구', c: 'bg-amber-400' },
        { d: 'D+30', t: '완전 삭제', s: '기록·사진까지 서버에서 지움', c: 'bg-slate-500' },
      ].map(x => (
        <div key={x.d} className="relative">
          <span className={`absolute -left-6 top-1 w-4 h-4 rounded-full ring-4 ring-slate-800 ${x.c}`} />
          <p className="text-[11px] font-bold text-slate-400 tabular-nums">{x.d}</p>
          <p className="text-sm font-semibold text-white">{x.t}</p>
          <p className="text-xs text-slate-400">{x.s}</p>
        </div>
      ))}
    </div>
  </div>
);

export const PrivacyMock = () => (
  <div className="rounded-2xl bg-slate-800/60 p-4 space-y-2" aria-hidden>
    {[
      ['비밀번호', 'BCrypt 단방향 암호화', '$2a$10$Xk9…'],
      ['로그인', '토큰 1시간 · 쓰는 동안만 연장', 'eyJhbGci…'],
      ['내 기록', '본인 계정에서만 조회', '다른 회원 ✕'],
    ].map(([k, v, code]) => (
      <div key={k} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
        <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">{k}</p>
          <p className="text-[11px] text-slate-400 truncate">{v}</p>
        </div>
        <code className="hidden sm:block text-[10px] text-slate-500 font-mono">{code}</code>
      </div>
    ))}
  </div>
);
