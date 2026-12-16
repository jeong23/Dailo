import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDot, Notice, NOTICE_CATEGORY } from '../api/site';
import { useEscapeKey } from '../hooks/useEscapeKey';

// 앱 안 공지 팝업 — 관리자가 '앱에 팝업으로 띄우기'를 켠 공지 중 아직 안 닫은 가장 최근 것 하나
// '다시 보지 않기' = localStorage에 id 저장 (기기별), '닫기' = 이번 탭에서만 (sessionStorage)
const SEEN_KEY = 'noticePopupSeen';
const SESSION_KEY = 'noticePopupClosed';

const readIds = (store: Storage, key: string): number[] => {
  try { return JSON.parse(store.getItem(key) || '[]'); } catch { return []; }
};

export const NoticePopup = () => {
  const [notice, setNotice] = useState<Notice | null>(null);
  useEscapeKey(!!notice, () => close(false));

  useEffect(() => {
    const skip = new Set([...readIds(localStorage, SEEN_KEY), ...readIds(sessionStorage, SESSION_KEY)]);
    api.get('/public/notices', { params: { popup: true } })
      .then(res => setNotice((res.data?.data as Notice[] ?? []).find(n => !skip.has(n.id)) ?? null))
      .catch(() => {});
  }, []);

  const close = (forever: boolean) => {
    if (!notice) return;
    const [store, key] = forever ? [localStorage, SEEN_KEY] : [sessionStorage, SESSION_KEY];
    try { store.setItem(key, JSON.stringify([...readIds(store, key), notice.id].slice(-50))); } catch {}
    setNotice(null);
  };

  if (!notice) return null;
  const cat = NOTICE_CATEGORY[notice.category];
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in"
      role="dialog" aria-modal="true" aria-labelledby="notice-popup-title" onClick={() => close(false)}>
      <div className="bg-white dark:bg-dark-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain animate-sheet-up sm:animate-rise-in"
        onClick={e => e.stopPropagation()}>
        <div className="p-6 pb-4">
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${cat?.badge}`}>{cat?.label}</span>
            <span className="text-xs text-slate-400 tabular-nums">{formatDot(notice.createdAt)}</span>
          </div>
          <h3 id="notice-popup-title" className="mt-3 text-lg font-bold text-slate-900 dark:text-dark-text break-keep">{notice.title}</h3>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words line-clamp-[10]">{notice.body}</p>
          <Link to={`/notices/${notice.id}`} onClick={() => close(false)} className="mt-2 inline-flex items-center min-h-[44px] text-sm font-semibold text-primary-600 dark:text-primary-400">
            자세히 보기 →
          </Link>
        </div>
        <div className="flex border-t border-slate-100 dark:border-dark-border pb-[env(safe-area-inset-bottom)] sm:pb-0">
          <button type="button" onClick={() => close(true)} className="flex-1 min-h-[52px] text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800">
            다시 보지 않기
          </button>
          <button type="button" onClick={() => close(false)} autoFocus className="flex-1 min-h-[52px] text-sm font-bold text-primary-600 dark:text-primary-400 border-l border-slate-100 dark:border-dark-border hover:bg-slate-50 dark:hover:bg-slate-800">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
