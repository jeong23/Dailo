import { ReactNode, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { logout } from '../../api/axios';
import { SessionTimeout } from '../../components/SessionTimeout';

// 관리자 페이지 틀 — 앱 Layout과 분리(어두운 사이드바 CMS). 권한은 서버(/api/admin/** = ROLE_ADMIN)
//  데스크탑: 왼쪽 사이드바 / 모바일: 상단 바 + 가로 메뉴 칩

export const ADMIN_NAV = [
  { path: '/admin', label: '대시보드', icon: 'M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6v-9h-6v9zm0-16v5h6V4h-6z' },
  { path: '/admin/members', label: '회원', icon: 'M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 10a3 3 0 100-6 3 3 0 000 6zm13 9v-1a4 4 0 00-3-3.87M16 4.13a3 3 0 010 5.74' },
  { path: '/admin/notices', label: '공지 관리', icon: 'M11 5.88V19.24a1.76 1.76 0 01-3.42.59l-2.15-6.15M18 13a3 3 0 100-6M5.44 13.68A4 4 0 017 6h1.83C12.93 6 16.4 4.77 18 3v14c-1.6-1.77-5.07-3-9.17-3H7a4 4 0 01-1.56-.32z' },
  { path: '/admin/settings', label: '기능 설정', icon: 'M10.3 4.3c.4-1.7 3-1.7 3.4 0a1.7 1.7 0 002.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 001 2.5c1.8.4 1.8 3 0 3.4a1.7 1.7 0 00-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 00-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 00-2.5-1c-1.6.9-3.3-.9-2.4-2.4a1.7 1.7 0 00-1.1-2.6c-1.7-.4-1.7-3 0-3.4a1.7 1.7 0 001.1-2.5c-.9-1.6.8-3.3 2.4-2.4a1.7 1.7 0 002.5-1.1zM15 12a3 3 0 11-6 0 3 3 0 016 0z' },
  { path: '/admin/logs', label: '변경 이력', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
];

const Icon = ({ d, className = 'w-[18px] h-[18px]' }: { d: string; className?: string }) => (
  <svg className={`${className} shrink-0`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={d} />
  </svg>
);

export const AdminLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const isActive = (p: string) => (p === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(p));
  const current = ADMIN_NAV.find(n => isActive(n.path));
  const [name] = useState(() => localStorage.getItem('memberName') || '관리자');

  useEffect(() => { document.title = `${current?.label ?? '관리자'} · Dailo 관리자`; }, [current]);

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-slate-100 dark:bg-dark-bg text-slate-900 dark:text-dark-text">
      {/* 데스크탑 사이드바 */}
      <aside className="hidden lg:flex w-60 flex-col bg-slate-950 text-slate-300 flex-shrink-0">
        <div className="h-16 px-5 flex items-center gap-2 border-b border-white/5">
          <img src="/dailo_logo_nobg.png" alt="Dailo" className="h-6 w-auto" style={{ filter: 'brightness(0) invert(1)' }} />
          <span className="rounded-md bg-primary-500/20 text-primary-300 text-[10px] font-bold px-1.5 py-0.5 tracking-wider">ADMIN</span>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-semibold text-slate-500">운영</p>
          {ADMIN_NAV.map(n => {
            const active = isActive(n.path);
            return (
              <Link key={n.path} to={n.path} aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 min-h-[42px] px-3 rounded-xl text-sm font-medium transition-colors ${
                  active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}>
                <Icon d={n.icon} />
                {n.label}
                {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-400" />}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/5 space-y-1">
          <div className="px-3 py-2 flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-700 text-white text-sm font-bold flex items-center justify-center shrink-0">{name.slice(0, 1)}</span>
            <span className="min-w-0"><b className="block text-sm text-white truncate">{name}</b><span className="text-[11px] text-slate-500">관리자</span></span>
          </div>
          <Link to="/my" className="flex items-center gap-3 min-h-[40px] px-3 rounded-xl text-sm text-slate-400 hover:bg-white/5 hover:text-white">
            <Icon d="M10 19l-7-7 7-7M3 12h18" />서비스로 돌아가기
          </Link>
          <Link to="/" className="flex items-center gap-3 min-h-[40px] px-3 rounded-xl text-sm text-slate-400 hover:bg-white/5 hover:text-white">
            <Icon d="M3 11l9-7 9 7M5 10v10h14V10" />대표 홈페이지
          </Link>
          <button type="button" onClick={logout} className="w-full flex items-center gap-3 min-h-[40px] px-3 rounded-xl text-sm text-slate-400 hover:bg-rose-500/10 hover:text-rose-300">
            <Icon d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />로그아웃
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* 모바일·태블릿 상단 */}
        <header className="lg:hidden bg-slate-950 text-white pt-[env(safe-area-inset-top)] flex-shrink-0">
          <div className="h-14 px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <img src="/dailo_logo_nobg.png" alt="Dailo" className="h-5 w-auto" style={{ filter: 'brightness(0) invert(1)' }} />
              <span className="rounded-md bg-primary-500/20 text-primary-300 text-[10px] font-bold px-1.5 py-0.5">ADMIN</span>
            </div>
            <Link to="/my" className="inline-flex items-center min-h-[44px] px-3 -mr-2 rounded-xl text-sm text-slate-300 hover:bg-white/10">서비스로 →</Link>
          </div>
          <nav className="flex gap-1.5 overflow-x-auto no-scrollbar px-4 pb-3" aria-label="관리자 메뉴">
            {ADMIN_NAV.map(n => {
              const active = isActive(n.path);
              return (
                <Link key={n.path} to={n.path} aria-current={active ? 'page' : undefined}
                  className={`shrink-0 inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full text-sm font-medium ${
                    active ? 'bg-white text-slate-900' : 'bg-white/10 text-slate-300'
                  }`}>
                  <Icon d={n.icon} className="w-4 h-4" />{n.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 py-6 lg:py-10 pb-[calc(2rem+env(safe-area-inset-bottom))]">
            {children}
          </div>
        </main>
      </div>
      <SessionTimeout />
    </div>
  );
};

// 페이지 머리 — 앱 페이지 헤더 패턴과 같게 (작은 맥락 + 큰 제목 + 설명)
export const AdminHeader = ({ title, lead, right }: { title: string; lead?: ReactNode; right?: ReactNode }) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6 lg:mb-8">
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mb-1">관리자 · 운영</p>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-dark-text">{title}</h1>
      {lead && <p className="mt-1.5 text-sm text-slate-500 dark:text-dark-muted leading-relaxed">{lead}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </div>
);

// 403 등 공통 오류 — 관리자 아님이면 안내
export const AdminError = ({ status }: { status?: number }) => (
  <div className="rounded-3xl bg-white dark:bg-dark-card p-10 text-center shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none">
    <p className="text-4xl" aria-hidden>{status === 403 ? '🔒' : '⚠️'}</p>
    <p className="mt-4 font-bold text-slate-900 dark:text-dark-text">{status === 403 ? '관리자만 볼 수 있어요' : '불러오지 못했어요'}</p>
    <p className="mt-1 text-sm text-slate-500 dark:text-dark-muted">
      {status === 403 ? '관리자 권한은 DB에서 member.role = ADMIN 으로 지정해요.' : '잠시 뒤 다시 시도해 주세요.'}
    </p>
    <Link to="/my" className="mt-6 inline-flex items-center min-h-[44px] px-5 rounded-full bg-primary-600 text-white text-sm font-semibold">서비스로 돌아가기</Link>
  </div>
);

// "2026-12-10T…" → "3일 전" / "방금"
export const timeAgo = (iso: string | null | undefined): string => {
  if (!iso) return '기록 없음';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}일 전`;
  const mo = Math.floor(d / 30);
  return mo < 12 ? `${mo}개월 전` : `${Math.floor(mo / 12)}년 전`;
};

export const card = 'rounded-2xl bg-white dark:bg-dark-card shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none';
