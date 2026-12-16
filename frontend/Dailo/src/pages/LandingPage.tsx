import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAuthenticated } from '../api/axios';
import { fetchNotices, formatDot, Notice, NOTICE_CATEGORY, usePublicConfig } from '../api/site';
import { SiteFooter, SiteHeader } from '../components/site/SiteChrome';
import {
  ExportMock, FitnessMock, HeroPhoneMock, IdleLogoutMock, InvestMock, LedgerMock, PlannerMock, PrivacyMock, WithdrawMock,
} from '../components/site/Mockups';
import { monthEndForecast } from '../utils/forecast';
import { settlePeriod } from '../utils/format';
import { useEscapeKey } from '../hooks/useEscapeKey';

// 대표 홈페이지 (/) — 로그인 없이 보는 서비스 소개. 앱(가계부·플래너…)은 로그인 후 /my (마이페이지)
// 화면 미리보기는 components/site/Mockups (예시 숫자), 공지·설정은 /api/public

// 화면에 들어오면 .reveal → .is-visible
const useReveal = () => {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)'));
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('is-visible')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  });
};

const SectionHead = ({ eyebrow, title, desc, dark = false }: { eyebrow: string; title: React.ReactNode; desc?: string; dark?: boolean }) => (
  <div className="reveal max-w-2xl">
    <p className={`text-sm font-bold tracking-wide ${dark ? 'text-primary-300' : 'text-primary-600'}`}>{eyebrow}</p>
    <h2 className={`mt-3 text-3xl sm:text-4xl font-bold leading-tight tracking-tight ${dark ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{title}</h2>
    {desc && <p className={`mt-4 text-base sm:text-lg leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>{desc}</p>}
  </div>
);

// ── 기능 탭 ──
const FEATURES = [
  {
    key: 'ledger', label: '가계부', emoji: '💳',
    title: '월급날 기준으로 돌아가는 가계부',
    points: ['월급일을 정하면 정산월이 자동으로 — 25일에 받으면 25일부터 새 달', '고정비·할부는 이번 달 몫만 계산, 적금 납입은 지출과 따로', '이 속도면 월말에 얼마 쓰는지, 남은 날 하루 쓸 수 있는 돈까지'],
    Mock: LedgerMock,
  },
  {
    key: 'invest', label: '자산 · 투자', emoji: '📈',
    title: '쌓인 돈을 한눈에, 이번 달 할 일까지',
    points: ['현금·적금·청약·투자 계좌를 한곳에 모아 순자산 추이로', '테마 목표 비중을 정하면 이번 달 몇 주 사고팔지 계산', '실시간 시세 반영, 체결하면 예수금까지 같이 맞춤'],
    Mock: InvestMock,
  },
  {
    key: 'planner', label: '플래너', emoji: '🗓️',
    title: 'Big 3와 타임박스로 끝내는 하루',
    points: ['오늘 꼭 할 3가지와 떠오르는 일(Brain Dump)을 끌어서 정리', '30분 단위 타임박스 — 새벽 4시까지 하루로 이어서', '월간 보드에서 한 달을 보고, 날짜를 누르면 그날 플래너로'],
    Mock: PlannerMock,
  },
  {
    key: 'fitness', label: '운동 · 습관', emoji: '🏃',
    title: '운동 기록도 같은 앱에서',
    points: ['러닝 거리·시간을 넣으면 페이스 자동 계산, 지도에 위치 표시', '웨이트는 세트·무게·횟수, 지난 기록 비교와 휴식 타이머', '습관 체크는 잔디처럼 쌓이고 연속 기록이 보여요'],
    Mock: FitnessMock,
  },
] as const;

const FeatureTabs = () => {
  const [active, setActive] = useState(0);
  const f = FEATURES[active];
  return (
    <div className="reveal mt-12">
      <div role="tablist" aria-label="기능" className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        {FEATURES.map((x, i) => (
          <button key={x.key} role="tab" aria-selected={i === active} aria-controls={`feat-${x.key}`} onClick={() => setActive(i)}
            className={`shrink-0 inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full text-sm font-semibold transition-all ${
              i === active
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-lg'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none'
            }`}>
            <span aria-hidden>{x.emoji}</span>{x.label}
          </button>
        ))}
      </div>
      <div id={`feat-${f.key}`} role="tabpanel" key={f.key}
        className="mt-6 grid lg:grid-cols-[1fr_1.15fr] gap-6 lg:gap-10 items-center rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none dark:ring-1 dark:ring-white/10 animate-rise-in">
        <div className="min-w-0">
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-snug">{f.title}</h3>
          <ul className="mt-6 space-y-4">
            {f.points.map(p => (
              <li key={p} className="flex gap-3">
                <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-300 flex items-center justify-center">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                </span>
                <span className="text-slate-600 dark:text-slate-300 leading-relaxed">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 rounded-2xl bg-slate-50/70 dark:bg-white/[0.03] p-4 sm:p-6 ring-1 ring-slate-100 dark:ring-white/5">
          <f.Mock />
        </div>
      </div>
    </div>
  );
};

// ── 체험: 월말 예측 계산기 (앱과 같은 계산 — utils/forecast, settlePeriod) ──
const won = (n: number) => n.toLocaleString('ko-KR');

const ForecastDemo = () => {
  const [salaryDay, setSalaryDay] = useState(25);
  const [budget, setBudget] = useState(900000);
  const [spent, setSpent] = useState(420000);

  const result = useMemo(() => {
    const today = new Date();
    // 오늘이 속한 정산월 — 월급일 이후면 다음 달 (getSettleMonthForDate와 같은 규칙, 단 localStorage 대신 입력값)
    const base = today.getDate() >= salaryDay ? new Date(today.getFullYear(), today.getMonth() + 1, 1) : new Date(today.getFullYear(), today.getMonth(), 1);
    const settleMonth = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`;
    const period = settlePeriod(settleMonth, salaryDay);
    return { settleMonth, period, forecast: monthEndForecast(spent, budget, period, today) };
  }, [salaryDay, budget, spent]);

  const f = result.forecast;
  const over = f ? f.projected > budget : false;
  const ratio = f ? Math.min(150, (f.projected / Math.max(1, budget)) * 100) : 0;
  const md = (d: Date) => `${d.getMonth() + 1}.${d.getDate()}`;

  return (
    <div className="reveal grid lg:grid-cols-2 gap-6 mt-12">
      <div className="rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none dark:ring-1 dark:ring-white/10 space-y-7">
        <label className="block">
          <span className="flex justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">월급일 <b className="tabular-nums text-primary-600 dark:text-primary-300">매달 {salaryDay}일</b></span>
          <input type="range" min={1} max={31} value={salaryDay} onChange={e => setSalaryDay(Number(e.target.value))}
            className="mt-3 w-full accent-primary-600 h-2 cursor-pointer" aria-label="월급일" />
        </label>
        <label className="block">
          <span className="flex justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">이번 달 생활비 예산 <b className="tabular-nums">{won(budget)}원</b></span>
          <input type="range" min={300000} max={2500000} step={10000} value={budget} onChange={e => setBudget(Number(e.target.value))}
            className="mt-3 w-full accent-primary-600 h-2 cursor-pointer" aria-label="생활비 예산" />
        </label>
        <label className="block">
          <span className="flex justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">지금까지 쓴 돈 <b className="tabular-nums">{won(spent)}원</b></span>
          <input type="range" min={0} max={2500000} step={10000} value={spent} onChange={e => setSpent(Number(e.target.value))}
            className="mt-3 w-full accent-primary-600 h-2 cursor-pointer" aria-label="지금까지 쓴 돈" />
        </label>
        <p className="text-xs text-slate-400">입력한 값은 저장되지 않아요. 실제 앱에선 지출을 적으면 자동으로 계산돼요.</p>
      </div>

      <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-primary-500/30 blur-3xl" aria-hidden />
        <div className="relative">
          <p className="text-sm text-slate-400">
            {Number(result.settleMonth.slice(5))}월 정산 · <span className="tabular-nums">{md(result.period.start)} ~ {md(result.period.end)}</span>
          </p>
          {f ? (
            <>
              <p className="mt-4 text-slate-300">이 속도면 월말에</p>
              <p className={`text-4xl sm:text-5xl font-bold tabular-nums mt-1 ${over ? 'text-rose-400' : 'text-white'}`} aria-live="polite">{won(f.projected)}원</p>
              <div className="mt-6 h-3 rounded-full bg-white/10 overflow-hidden relative">
                <div className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-rose-400' : 'bg-gradient-to-r from-primary-400 to-emerald-400'}`} style={{ width: `${(ratio / 150) * 100}%` }} />
                <span className="absolute top-0 bottom-0 w-0.5 bg-white" style={{ left: `${(100 / 150) * 100}%` }} title="예산" />
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-400 tabular-nums">
                <span>{f.elapsedDays}일째 / {f.totalDays}일</span><span>예산 {won(budget)}원</span>
              </div>
              <div className={`mt-6 rounded-2xl px-4 py-3.5 ${over ? 'bg-rose-500/15 text-rose-200' : 'bg-emerald-500/15 text-emerald-200'}`}>
                {over
                  ? <>예산보다 <b className="tabular-nums">{won(f.projected - budget)}원</b> 더 쓸 것 같아요.</>
                  : <>예산 안이에요. 남은 날 하루 <b className="tabular-nums">{won(f.dailyAllowance ?? 0)}원</b>까지 괜찮아요.</>}
              </div>
            </>
          ) : (
            <p className="mt-6 text-slate-300 leading-relaxed">정산 기간이 시작된 지 3일이 안 됐어요.<br />첫날 큰 지출 하나로 예측이 튀지 않게, 3일째부터 보여 드려요.</p>
          )}
        </div>
      </div>
    </div>
  );
};

// ── 자동 로그아웃 체험 시트 (앱의 SessionTimeout과 같은 모양, 15초로 줄임) ──
const DEMO_SECONDS = 15;

const IdleDemoSheet = ({ idleMinutes, onClose }: { idleMinutes: number; onClose: () => void }) => {
  const [left, setLeft] = useState(DEMO_SECONDS);
  const [extended, setExtended] = useState(0);
  const [loggedOut, setLoggedOut] = useState(false);
  useEscapeKey(true, onClose);

  useEffect(() => {
    if (loggedOut) return;
    const t = setInterval(() => setLeft(s => {
      if (s <= 1) { setLoggedOut(true); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [loggedOut]);

  const R = 34, C = 2 * Math.PI * R;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="idle-demo-title" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 text-center animate-sheet-up sm:animate-rise-in max-h-[92dvh] overflow-y-auto overscroll-contain"
        onClick={e => e.stopPropagation()}>
        <span className="inline-block rounded-full bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300 text-xs font-semibold px-3 py-1 mb-4">체험 · 실제 로그아웃 안 돼요</span>
        {!loggedOut ? (
          <>
            <div className="relative w-24 h-24 mx-auto">
              <svg viewBox="0 0 80 80" className="w-24 h-24 -rotate-90" aria-hidden>
                <circle cx="40" cy="40" r={R} fill="none" strokeWidth="6" className="stroke-rose-100 dark:stroke-rose-500/20" />
                <circle cx="40" cy="40" r={R} fill="none" stroke="#f43f5e" strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - left / DEMO_SECONDS)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums text-rose-500" aria-live="polite">0:{String(left).padStart(2, '0')}</span>
            </div>
            <h3 id="idle-demo-title" className="mt-4 text-lg font-bold text-slate-900 dark:text-white">곧 자동 로그아웃돼요</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
              실제로는 <b>{idleMinutes}분</b> 동안 쓰지 않으면 로그아웃돼요.<br />끝나기 직전에 이 창이 떠요.
            </p>
            {extended > 0 && <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">시간을 {extended}번 늘렸어요 — 실제 앱은 서버 로그인도 같이 연장해요.</p>}
            <div className="flex gap-3 mt-5">
              <button type="button" onClick={() => setLoggedOut(true)}
                className="flex-1 min-h-[44px] py-3 border border-slate-200 dark:border-white/15 rounded-xl font-medium text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5">
                로그아웃
              </button>
              <button type="button" autoFocus onClick={() => { setLeft(DEMO_SECONDS); setExtended(n => n + 1); }}
                className="flex-1 min-h-[44px] py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700">
                계속 사용하기
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-3xl" aria-hidden>🔒</div>
            <h3 id="idle-demo-title" className="mt-4 text-lg font-bold text-slate-900 dark:text-white">안전하게 로그아웃됐어요</h3>
            <div className="mt-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 text-sm px-4 py-3 text-left">
              로그인 화면에서 이렇게 알려 드려요:<br />
              <b>“{idleMinutes}분 동안 사용하지 않아 자동 로그아웃됐어요. 다시 로그인해 주세요.”</b>
            </div>
            <p className="text-xs text-slate-400 mt-3">여러 탭을 열어 둬도 같은 시계를 봐서, 한 탭에서 쓰는 중이면 다른 탭도 안 끊겨요.</p>
            <div className="flex gap-3 mt-5">
              <button type="button" onClick={() => { setLoggedOut(false); setLeft(DEMO_SECONDS); setExtended(0); }}
                className="flex-1 min-h-[44px] py-3 border border-slate-200 dark:border-white/15 rounded-xl font-medium text-slate-600 dark:text-slate-200">다시 체험</button>
              <button type="button" onClick={onClose} className="flex-1 min-h-[44px] py-3 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-xl font-bold">닫기</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ── 자주 묻는 질문 ──
const FAQ = (idleMinutes: number) => [
  { q: 'Dailo는 어떤 앱인가요?', a: '가계부·자산·투자 기록, 하루 플래너, 운동·습관 기록을 한곳에서 하는 개인 관리 앱이에요. 웹으로 쓰고, 폰에서는 홈 화면에 앱처럼 설치할 수 있어요.' },
  { q: '은행·증권 계좌를 연결해야 하나요?', a: '아니요. 계좌 연결이나 공인인증서 없이 직접 적는 방식이에요. 금융 계정 정보를 받지 않아요. 투자 시세만 종목코드로 불러와요.' },
  { q: '투자 종목을 추천해 주나요?', a: '추천하지 않아요. 내가 정한 목표 비중과 보유 종목을 기준으로 몇 주를 사고팔면 비중이 맞는지만 계산해요. 투자 판단은 본인이 하셔야 해요.' },
  { q: '자동 로그아웃은 언제 되나요?', a: `${idleMinutes}분 동안 아무 조작이 없으면 로그아웃돼요. 끝나기 직전에 남은 시간이 보이는 안내 창이 뜨고, '계속 사용하기'를 누르면 이어서 쓸 수 있어요.` },
  { q: '내 기록을 다른 데로 옮길 수 있나요?', a: '화면 설정 → 내 데이터 내보내기에서 원하는 묶음만 골라 CSV ZIP으로 받을 수 있어요. 엑셀·구글 시트에서 바로 열려요.' },
  { q: '탈퇴하면 데이터는 어떻게 되나요?', a: '탈퇴하면 바로 로그인이 막히고, 30일 동안은 다시 로그인해서 복구할 수 있어요. 30일이 지나면 기록과 올린 사진까지 서버에서 모두 지워요.' },
];

const FaqItem = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 dark:border-white/10">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 py-5 text-left min-h-[56px]">
        <span className="font-semibold text-slate-900 dark:text-white">{q}</span>
        <span className={`w-8 h-8 shrink-0 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center transition-transform duration-300 ${open ? 'rotate-45' : ''}`} aria-hidden>
          <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeWidth={2.5} d="M12 5v14M5 12h14" /></svg>
        </span>
      </button>
      <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <p className="overflow-hidden text-slate-500 dark:text-slate-400 leading-relaxed pr-12">{a}<span className="block h-5" /></p>
      </div>
    </div>
  );
};

export const LandingPage = () => {
  const config = usePublicConfig();
  const loggedIn = isAuthenticated();
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [idleDemo, setIdleDemo] = useState(false);
  useReveal();

  useEffect(() => {
    document.title = 'Dailo — 돈, 하루, 운동을 한 곳에서';
    fetchNotices(3).then(setNotices).catch(() => setNotices([]));
  }, []);

  const startCta = loggedIn
    ? { to: '/my', label: '내 Dailo로 가기' }
    : config.signupOpen ? { to: '/signup', label: '무료로 시작하기' } : { to: '/login', label: '로그인' };

  return (
    <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white overflow-x-hidden">
      <SiteHeader overHero />

      {/* ── 히어로 ── */}
      <section className="relative bg-slate-950 text-white pt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full bg-primary-600/30 blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-emerald-500/10 blur-[100px]" />
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        </div>
        <div className="relative mx-auto max-w-6xl px-5 pt-14 sm:pt-20 pb-20 lg:pb-28 grid lg:grid-cols-[1.1fr_1fr] gap-14 lg:gap-8 items-center">
          <div className="text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 ring-1 ring-white/15 px-3.5 py-1.5 text-xs sm:text-sm text-slate-200 animate-rise-in">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />가계부 · 자산 · 플래너 · 운동
            </p>
            <h1 className="mt-6 text-[2.5rem] leading-[1.15] sm:text-6xl font-extrabold tracking-tight animate-rise-in [animation-delay:80ms]">
              돈, 하루, 운동.<br />
              <span className="bg-gradient-to-r from-primary-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">한 곳에서 정리돼요</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0 animate-rise-in [animation-delay:160ms]">
              월급날에 맞춰 돌아가는 가계부, 쌓인 자산과 이번 달 투자 할 일,{' '}<br className="hidden sm:block" />
              Big 3 플래너와 러닝·웨이트 기록까지. 흩어진 앱 대신 Dailo 하나로.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start animate-rise-in [animation-delay:240ms]">
              <Link to={startCta.to} className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-2xl bg-primary-500 hover:bg-primary-400 text-white font-bold text-base shadow-xl shadow-primary-500/30 transition-colors">
                {startCta.label}
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5-5 5M6 12h12" /></svg>
              </Link>
              <a href="#features" className="inline-flex items-center justify-center min-h-[52px] px-7 rounded-2xl bg-white/10 hover:bg-white/15 ring-1 ring-white/15 text-white font-semibold text-base transition-colors">
                기능 둘러보기
              </a>
            </div>
            {!config.signupOpen && !loggedIn && (
              <p className="mt-4 text-sm text-amber-300">지금은 새 가입을 잠시 받지 않아요. 기존 회원은 로그인해서 쓸 수 있어요.</p>
            )}
          </div>
          <div className="relative py-6 animate-rise-in [animation-delay:200ms]">
            <HeroPhoneMock />
          </div>
        </div>
        {/* 아래로 이어지는 곡선 */}
        <svg className="relative block w-full h-10 sm:h-16 text-slate-50 dark:text-slate-950" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden>
          <path fill="currentColor" d="M0 64V32C240 0 480 0 720 16s480 48 720 16v32z" />
        </svg>
      </section>

      {/* ── 한 줄 요약 ── */}
      <section className="mx-auto max-w-6xl px-5 -mt-2 sm:-mt-4 relative">
        <div className="reveal grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['💳', '정산월 가계부', '월급일 기준 자동'],
            ['📊', '순자산 추이', '현금·적금·투자 합산'],
            ['✅', 'Big 3 플래너', '30분 타임박스'],
            ['🏃', '운동·습관', '러닝·웨이트·잔디'],
          ].map(([e, t, s]) => (
            <div key={t} className="rounded-2xl bg-white dark:bg-slate-900 dark:ring-1 dark:ring-white/10 p-4 sm:p-5 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none min-w-0">
              <span className="text-2xl" aria-hidden>{e}</span>
              <p className="mt-2 font-bold text-slate-900 dark:text-white truncate">{t}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{s}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 기능 ── */}
      <section id="features" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-20 sm:py-28">
        <SectionHead eyebrow="FEATURES" title={<>한 앱, 네 가지 기록</>}
          desc="메뉴를 눌러 실제 화면 구성을 미리 보세요. 숫자는 예시예요." />
        <FeatureTabs />
      </section>

      {/* ── 체험 ── */}
      <section id="demo" className="scroll-mt-20 bg-white dark:bg-slate-900/40 border-y border-slate-100 dark:border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <SectionHead eyebrow="TRY IT" title={<>이 속도면, 월말에 얼마?</>}
            desc="Dailo 대시보드의 '월말 예측'을 그대로 옮겨 왔어요. 숫자를 움직여 보세요." />
          <ForecastDemo />
        </div>
      </section>

      {/* ── 안심 설계 ── */}
      <section id="safety" className="scroll-mt-20 bg-slate-950 text-white relative overflow-hidden">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 w-[800px] h-[400px] bg-primary-600/20 blur-[120px] pointer-events-none" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 py-20 sm:py-28">
          <SectionHead dark eyebrow="SAFETY" title={<>내 돈 기록이니까,<br className="sm:hidden" /> 안심하고 쓰도록</>}
            desc="개인 금융 기록을 다루는 앱이라 보이지 않는 곳까지 신경 썼어요." />

          <div className="mt-12 grid lg:grid-cols-[1.2fr_1fr] gap-5">
            {/* 자동 로그아웃 — 큰 카드 */}
            <article className="reveal rounded-3xl bg-white/[0.04] ring-1 ring-white/10 p-6 sm:p-8 grid sm:grid-cols-2 gap-6 items-center">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 text-rose-300 text-xs font-bold px-3 py-1">⏰ 자동 로그아웃</span>
                <h3 className="mt-4 text-2xl font-bold leading-snug">자리를 비우면<br />알아서 잠가요</h3>
                <p className="mt-3 text-slate-400 leading-relaxed text-sm sm:text-base">
                  <b className="text-white">{config.idleMinutes}분</b> 동안 아무 조작이 없으면 로그아웃해요. 끝나기 직전엔 남은 시간이 줄어드는 안내 창이 떠서, 한 번 누르면 이어서 쓸 수 있어요.
                </p>
                <button type="button" onClick={() => setIdleDemo(true)}
                  className="mt-6 inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 transition-colors">
                  15초로 체험해 보기
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden><path d="M8 5.5v13l11-6.5z" /></svg>
                </button>
              </div>
              <IdleLogoutMock idleMinutes={config.idleMinutes} />
            </article>

            <article className="reveal rounded-3xl bg-white/[0.04] ring-1 ring-white/10 p-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold px-3 py-1">🔐 암호화 · 분리</span>
              <h3 className="mt-4 text-xl font-bold">내 기록은 나만</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">비밀번호는 복원할 수 없게 암호화하고, 모든 기록은 본인 계정으로만 조회돼요. 관리자 화면에도 가계부·일기 내용은 나오지 않아요.</p>
              <div className="mt-5"><PrivacyMock /></div>
            </article>

            <article className="reveal rounded-3xl bg-white/[0.04] ring-1 ring-white/10 p-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold px-3 py-1">📦 내 데이터 내보내기</span>
              <h3 className="mt-4 text-xl font-bold">언제든 통째로 가져가기</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">원하는 묶음만 골라 CSV ZIP으로. 다른 앱으로 옮기거나 엑셀로 따로 분석해도 돼요.</p>
              <div className="mt-5"><ExportMock /></div>
            </article>

            <article className="reveal rounded-3xl bg-white/[0.04] ring-1 ring-white/10 p-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 text-violet-300 text-xs font-bold px-3 py-1">🗓️ 탈퇴 30일 유예</span>
              <h3 className="mt-4 text-xl font-bold">실수로 탈퇴해도 괜찮아요</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">30일 동안은 다시 로그인하면 그대로 복구. 그 뒤엔 사진까지 깨끗이 지워요.</p>
              <div className="mt-5"><WithdrawMock /></div>
            </article>
          </div>

          <ul className="reveal mt-5 grid sm:grid-cols-3 gap-3 text-sm">
            {[
              ['🌙', '다크 모드 · 색 테마', '시스템 설정을 따라가거나 강조색을 직접'],
              ['📱', '홈 화면에 설치', '폰에서 앱처럼 — 하단 탭으로 엄지 한 번'],
              ['🧾', '은행 연동 없음', '금융 계정·인증서 정보를 받지 않아요'],
            ].map(([e, t, s]) => (
              <li key={t} className="rounded-2xl bg-white/[0.04] ring-1 ring-white/10 px-4 py-4 flex gap-3 min-w-0">
                <span className="text-xl" aria-hidden>{e}</span>
                <span className="min-w-0"><b className="block text-white">{t}</b><span className="text-slate-400">{s}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── 소식 ── */}
      <section id="news" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-20 sm:py-28">
        <div className="flex items-end justify-between gap-4">
          <SectionHead eyebrow="NEWS" title="Dailo 소식" />
          <Link to="/notices" className="reveal shrink-0 inline-flex items-center gap-1 min-h-[44px] text-sm font-semibold text-primary-600 dark:text-primary-300 hover:underline">
            전체 보기 <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="reveal mt-8 grid md:grid-cols-3 gap-4">
          {notices === null && [0, 1, 2].map(i => <div key={i} className="h-40 rounded-3xl bg-white dark:bg-slate-900 animate-pulse" />)}
          {notices?.length === 0 && (
            <p className="md:col-span-3 rounded-3xl bg-white dark:bg-slate-900 p-8 text-center text-slate-400">아직 올라온 소식이 없어요.</p>
          )}
          {notices?.map(n => (
            <Link key={n.id} to={`/notices/${n.id}`}
              className="group rounded-3xl bg-white dark:bg-slate-900 dark:ring-1 dark:ring-white/10 p-6 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none hover:-translate-y-1 hover:shadow-xl transition-all min-w-0 flex flex-col">
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${NOTICE_CATEGORY[n.category]?.badge}`}>{NOTICE_CATEGORY[n.category]?.label}</span>
                {n.pinned && <span className="text-xs text-rose-500 font-semibold">고정</span>}
              </div>
              <h3 className="mt-4 font-bold text-lg text-slate-900 dark:text-white line-clamp-2 group-hover:text-primary-600 dark:group-hover:text-primary-300">{n.title}</h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 line-clamp-2 flex-1">{n.body}</p>
              <p className="mt-4 text-xs text-slate-400 tabular-nums">{formatDot(n.createdAt)}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="scroll-mt-20 bg-white dark:bg-slate-900/40 border-t border-slate-100 dark:border-white/5">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28 grid lg:grid-cols-[1fr_1.6fr] gap-10">
          <SectionHead eyebrow="FAQ" title={<>자주 묻는<br className="hidden lg:block" /> 질문</>} desc="더 궁금한 건 소식 페이지의 공지를 확인해 주세요." />
          <div className="reveal">
            {FAQ(config.idleMinutes).map(x => <FaqItem key={x.q} {...x} />)}
          </div>
        </div>
      </section>

      {/* ── 마지막 CTA ── */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="reveal relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary-600 via-primary-700 to-slate-900 px-6 py-14 sm:p-16 text-center text-white">
          <div className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full bg-white/10 blur-2xl" aria-hidden />
          <h2 className="relative text-3xl sm:text-4xl font-bold leading-tight">오늘부터, 정리된 하루</h2>
          <p className="relative mt-4 text-white/80">가입은 아이디·이름·비밀번호만. 1분이면 충분해요.</p>
          <Link to={startCta.to} className="relative mt-8 inline-flex items-center justify-center gap-2 min-h-[52px] px-8 rounded-2xl bg-white text-primary-700 font-bold hover:bg-primary-50 transition-colors">
            {startCta.label}
          </Link>
        </div>
      </section>

      <SiteFooter />
      {idleDemo && <IdleDemoSheet idleMinutes={config.idleMinutes} onClose={() => setIdleDemo(false)} />}
    </div>
  );
};
