import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAuthenticated } from '../../api/axios';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useTheme } from '../../utils/theme';

// 대표 홈페이지·소식 페이지 공용 상단바 / 하단 — 앱(Layout)과 따로
// 로그인 상태면 '내 Dailo' 버튼이 마이페이지(/my)로, 아니면 로그인·시작하기

const NAV = [
  { href: '/#features', label: '기능' },
  { href: '/#demo', label: '체험' },
  { href: '/#safety', label: '안심 설계' },
  { href: '/notices', label: '소식' },
  { href: '/#faq', label: '자주 묻는 질문' },
];

export const SiteHeader = ({ overHero = false }: { overHero?: boolean }) => {
  const [scrolled, setScrolled] = useState(!overHero);
  const [open, setOpen] = useState(false);
  const loggedIn = isAuthenticated();
  const { isDark } = useTheme();
  useEscapeKey(open, () => setOpen(false));

  useEffect(() => {
    if (!overHero) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overHero]);

  // 히어로 위(투명)일 땐 흰 글자, 스크롤하면 흰 배경 + 진한 글자
  const light = overHero && !scrolled && !open;

  return (
    <header className={`fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${
      light ? 'bg-transparent' : 'bg-white/85 dark:bg-slate-950/85 backdrop-blur-lg border-b border-slate-200/60 dark:border-white/10'
    }`}>
      <div className="mx-auto max-w-6xl h-16 px-5 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 min-w-0" aria-label="Dailo 홈">
          <img src="/dailo_logo_nobg.png" alt="Dailo" className="h-7 w-auto object-contain"
            style={light ? { filter: 'brightness(0) invert(1)' } : isDark ? { filter: 'brightness(2)' } : undefined} />
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="주 메뉴">
          {NAV.map(n => (
            <a key={n.href} href={n.href}
              className={`px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                light ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10'
              }`}>
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {loggedIn ? (
            <Link to="/my" className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-lg shadow-primary-600/25 transition-colors">
              내 Dailo
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </Link>
          ) : (
            <>
              <Link to="/login" className={`hidden sm:inline-flex items-center min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors ${
                light ? 'text-white hover:bg-white/10' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}>로그인</Link>
              <Link to="/signup" className="inline-flex items-center min-h-[40px] px-4 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-lg shadow-primary-600/25 transition-colors">
                시작하기
              </Link>
            </>
          )}
          <button type="button" onClick={() => setOpen(o => !o)} aria-label={open ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={open}
            className={`md:hidden w-11 h-11 -mr-2 flex items-center justify-center rounded-xl ${light ? 'text-white hover:bg-white/10' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'}`}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              {open
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t border-slate-200/60 dark:border-white/10 bg-white dark:bg-slate-950 px-5 pb-4 animate-fade-in" aria-label="모바일 메뉴">
          {NAV.map(n => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)}
              className="flex items-center min-h-[48px] text-base font-medium text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-white/5 last:border-0">
              {n.label}
            </a>
          ))}
          {!loggedIn && (
            <Link to="/login" className="mt-3 flex items-center justify-center min-h-[48px] rounded-2xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 font-semibold">
              로그인
            </Link>
          )}
        </nav>
      )}
    </header>
  );
};

export const SiteFooter = () => (
  <footer className="bg-slate-950 text-slate-400 pb-[env(safe-area-inset-bottom)]">
    <div className="mx-auto max-w-6xl px-5 py-12 grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
      <div className="min-w-0">
        <img src="/dailo_logo_nobg.png" alt="Dailo" className="h-7 w-auto object-contain" style={{ filter: 'brightness(0) invert(1)' }} />
        <p className="mt-4 text-sm leading-relaxed max-w-xs">
          돈의 흐름, 하루의 계획, 몸의 기록을 한곳에. 매일 조금씩 정리되는 나의 일상 관리 앱.
        </p>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-3">서비스</p>
        <ul className="space-y-2 text-sm">
          <li><a href="/#features" className="hover:text-white">기능 소개</a></li>
          <li><a href="/#safety" className="hover:text-white">안심 설계</a></li>
          <li><Link to="/notices" className="hover:text-white">소식</Link></li>
        </ul>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-3">시작하기</p>
        <ul className="space-y-2 text-sm">
          <li><Link to="/signup" className="hover:text-white">회원가입</Link></li>
          <li><Link to="/login" className="hover:text-white">로그인</Link></li>
          <li><a href="/#faq" className="hover:text-white">자주 묻는 질문</a></li>
        </ul>
      </div>
    </div>
    <div className="border-t border-white/5">
      <div className="mx-auto max-w-6xl px-5 py-5 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Dailo. All rights reserved.</p>
        <p>투자 관련 화면은 직접 입력한 정보를 계산해 보여 줄 뿐, 투자 권유가 아닙니다.</p>
      </div>
    </div>
  </footer>
);
