import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// window.confirm() 대신 쓰는 확인 창 — 회원 화면·관리자 화면 공용
//   const confirm = useConfirm();
//   if (!(await confirm({ title: '삭제할까요?', message: '…', confirmText: '삭제', tone: 'danger' }))) return;
// 모바일은 바텀시트, 데스크탑은 가운데 창. Esc·바깥 누르면 취소, Enter는 확인.
export type ConfirmOptions = {
  title: string;
  message?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  tone?: 'danger' | 'default';
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((o: ConfirmOptions | string) => Promise<boolean>) | null>(null);

export const ConfirmProvider = ({ children }: { children: React.ReactNode }) => {
  const [pending, setPending] = useState<Pending | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  pendingRef.current = pending;

  const confirm = useCallback((o: ConfirmOptions | string) => new Promise<boolean>(resolve => {
    pendingRef.current?.resolve(false); // 열려 있던 창은 취소로 닫음
    setPending({ ...(typeof o === 'string' ? { title: o } : o), resolve });
  }), []);

  const close = useCallback((ok: boolean) => {
    pendingRef.current?.resolve(ok);
    setPending(null);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && <ConfirmSheet {...pending} onClose={close} />}
    </ConfirmContext.Provider>
  );
};

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm은 ConfirmProvider 안에서만 쓸 수 있어요');
  return ctx;
}

const ConfirmSheet = ({ title, message, confirmText = '확인', cancelText = '취소', tone = 'default', onClose }: ConfirmOptions & { onClose: (ok: boolean) => void }) => {
  const okRef = useRef<HTMLButtonElement>(null);
  const danger = tone === 'danger';

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    okRef.current?.focus();
    // 캡처 단계에서 먼저 받아 막음 — 뒤에 열린 시트의 Esc 핸들러(useEscapeKey)가 같이 닫히지 않게
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose(false); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); prevFocus?.focus?.(); };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in"
      role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby={message ? 'confirm-message' : undefined}
      onClick={() => onClose(false)}>
      <div className="bg-white dark:bg-dark-card w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 max-h-[92dvh] overflow-y-auto overscroll-contain animate-sheet-up sm:animate-rise-in"
        onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
        <div className={`mx-auto sm:mx-0 flex h-12 w-12 items-center justify-center rounded-2xl ${danger ? 'bg-rose-50 text-rose-500 dark:bg-rose-500/15' : 'bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300'}`}>
          {danger ? (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16.5v.01" />
            </svg>
          )}
        </div>
        <h3 id="confirm-title" className="mt-4 text-center sm:text-left text-lg font-bold text-slate-900 dark:text-dark-text break-keep">{title}</h3>
        {message && (
          <div id="confirm-message" className="mt-2 text-center sm:text-left text-sm leading-relaxed text-slate-500 dark:text-slate-400 break-keep">{message}</div>
        )}
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={() => onClose(false)}
            className="flex-1 min-h-[48px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 font-semibold">
            {cancelText}
          </button>
          <button ref={okRef} type="button" onClick={() => onClose(true)}
            className={`flex-1 min-h-[48px] rounded-xl text-white font-bold focus:outline-none focus-visible:ring-4 ${danger ? 'bg-rose-500 hover:bg-rose-600 focus-visible:ring-rose-500/30' : 'bg-primary-600 hover:bg-primary-700 focus-visible:ring-primary-500/30'}`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
