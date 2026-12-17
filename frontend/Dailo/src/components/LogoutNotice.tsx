import React, { useEffect, useRef } from 'react';
import type { LogoutReason } from '../utils/session';

// 로그아웃된 뒤 로그인 화면에 한 번 띄우는 안내 창 (mineholdings idle-notice 참고, 2026-12-17)
// 사유는 endSession(reason)이 sessionStorage에 남긴 것 — LoginPage가 takeLogoutReason()으로 한 번 읽어서 넘김
// 모바일은 바텀시트, 데스크탑은 가운데 창. 확인·Esc·Enter·바깥 누르면 닫힘

const CONTENT: Record<LogoutReason, { title: string; body: (min: number) => string; tone: 'primary' | 'amber' | 'slate' }> = {
  timeout: {
    title: '자동 로그아웃됐어요',
    body: m => `${m}분 동안 사용하지 않아\n내 정보를 지키려고 로그아웃했어요.\n다시 로그인해 주세요.`,
    tone: 'primary',
  },
  expired: {
    title: '로그인이 만료됐어요',
    body: () => '로그인한 지 오래돼서\n다시 확인이 필요해요.\n다시 로그인해 주세요.',
    tone: 'amber',
  },
  withdrawn: {
    title: '탈퇴 처리됐어요',
    body: () => '그동안 Dailo를 써 주셔서 고마워요.\n30일 안에 다시 로그인하면\n계정을 복구할 수 있어요.',
    tone: 'slate',
  },
};

const TONE = {
  primary: { icon: 'bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300', ring: 'bg-primary-500/10' },
  amber: { icon: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300', ring: 'bg-amber-500/10' },
  slate: { icon: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300', ring: 'bg-slate-500/10' },
};

const Icon = ({ reason }: { reason: LogoutReason }) => (
  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {reason === 'timeout' && (<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /><path d="M12 15v2" /></>)}
    {reason === 'expired' && (<><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></>)}
    {reason === 'withdrawn' && (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></>)}
  </svg>
);

export const LogoutNotice = ({ reason, idleMinutes, onClose }: { reason: LogoutReason; idleMinutes: number; onClose: () => void }) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const c = CONTENT[reason];
  const tone = TONE[c.tone];

  useEffect(() => {
    btnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-sm animate-fade-in"
      role="dialog" aria-modal="true" aria-labelledby="logout-notice-title" aria-describedby="logout-notice-body" onClick={onClose}>
      <div className="w-full sm:max-w-sm bg-white dark:bg-dark-card rounded-t-3xl sm:rounded-3xl shadow-2xl px-6 pt-6 sm:pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 max-h-[92dvh] overflow-y-auto overscroll-contain text-center animate-sheet-up sm:animate-rise-in"
        onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
        <div className={`relative mx-auto flex h-16 w-16 items-center justify-center rounded-full ${tone.icon}`}>
          <span className={`absolute -inset-2 rounded-full ${tone.ring}`} aria-hidden="true" />
          <span className="relative"><Icon reason={reason} /></span>
        </div>
        <h2 id="logout-notice-title" className="mt-5 text-lg font-bold text-slate-900 dark:text-dark-text break-keep">{c.title}</h2>
        <p id="logout-notice-body" className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400 whitespace-pre-line break-keep">
          {c.body(idleMinutes)}
        </p>
        <button ref={btnRef} type="button" onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/30">
          확인
        </button>
      </div>
    </div>
  );
};
