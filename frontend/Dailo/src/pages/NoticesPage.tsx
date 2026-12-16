import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import { fetchNotices, formatDot, Notice, NOTICE_CATEGORY, NoticeCategory } from '../api/site';
import { SiteFooter, SiteHeader } from '../components/site/SiteChrome';

// 소식 (/notices, /notices/:id) — 로그인 없이 보는 공지 목록·본문. 글은 관리자 페이지 '공지 관리'에서 씀

type Filter = 'ALL' | NoticeCategory;

const Badge = ({ c }: { c: NoticeCategory }) => (
  <span className={`rounded-full px-3 py-1 text-xs font-medium ${NOTICE_CATEGORY[c]?.badge}`}>{NOTICE_CATEGORY[c]?.label ?? c}</span>
);

const NoticeList = () => {
  const [items, setItems] = useState<Notice[] | null>(null);
  const [filter, setFilter] = useState<Filter>('ALL');
  useEffect(() => { fetchNotices(50).then(setItems).catch(() => setItems([])); }, []);
  const shown = (items ?? []).filter(n => filter === 'ALL' || n.category === filter);

  return (
    <>
      <p className="text-sm font-bold text-primary-600 dark:text-primary-300">NEWS</p>
      <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">Dailo 소식</h1>
      <p className="mt-3 text-slate-500 dark:text-slate-400">공지, 업데이트, 이벤트를 한곳에서 확인하세요.</p>

      <div className="mt-8 flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5" role="tablist" aria-label="분류">
        {(['ALL', 'NOTICE', 'UPDATE', 'EVENT'] as Filter[]).map(f => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
            className={`shrink-0 min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors ${
              filter === f ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
            }`}>
            {f === 'ALL' ? '전체' : NOTICE_CATEGORY[f].label}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-3xl bg-white dark:bg-slate-900 dark:ring-1 dark:ring-white/10 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
        {items === null && [0, 1, 2, 3].map(i => <div key={i} className="h-20 animate-pulse bg-slate-50 dark:bg-white/5" />)}
        {items !== null && shown.length === 0 && <p className="p-10 text-center text-slate-400">올라온 소식이 없어요.</p>}
        {shown.map(n => (
          <Link key={n.id} to={`/notices/${n.id}`} className="flex items-center gap-4 px-5 sm:px-6 py-5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Badge c={n.category} />
                {n.pinned && <span className="text-xs font-semibold text-rose-500">고정</span>}
              </div>
              <p className="mt-2 font-semibold text-slate-900 dark:text-white truncate">{n.title}</p>
            </div>
            <span className="shrink-0 text-sm text-slate-400 tabular-nums">{formatDot(n.createdAt)}</span>
          </Link>
        ))}
      </div>
    </>
  );
};

const NoticeDetail = ({ id }: { id: string }) => {
  const [n, setN] = useState<Notice | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    api.get(`/public/notices/${id}`).then(r => setN(r.data.data)).catch(() => setError(true));
  }, [id]);

  if (error) return <p className="py-20 text-center text-slate-400">공지를 찾을 수 없어요. <Link to="/notices" className="text-primary-600 underline">목록으로</Link></p>;
  if (!n) return <div className="h-64 rounded-3xl bg-white dark:bg-slate-900 animate-pulse" />;
  return (
    <article>
      <Link to="/notices" className="inline-flex items-center gap-1 min-h-[44px] text-sm font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white">← 소식 목록</Link>
      <div className="mt-4 flex items-center gap-2"><Badge c={n.category} /><span className="text-sm text-slate-400 tabular-nums">{formatDot(n.createdAt)}</span></div>
      <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-snug break-keep">{n.title}</h1>
      <div className="mt-8 rounded-3xl bg-white dark:bg-slate-900 dark:ring-1 dark:ring-white/10 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none p-6 sm:p-10">
        <p className="whitespace-pre-wrap break-words leading-8 text-slate-700 dark:text-slate-200">{n.body}</p>
      </div>
    </article>
  );
};

export const NoticesPage = () => {
  const { id } = useParams();
  useEffect(() => { document.title = 'Dailo 소식'; }, []);
  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 dark:bg-slate-950">
      <SiteHeader />
      <main className="flex-1 w-full mx-auto max-w-3xl px-5 pt-[calc(6rem+env(safe-area-inset-top))] pb-20">
        {id ? <NoticeDetail id={id} /> : <NoticeList />}
      </main>
      <SiteFooter />
    </div>
  );
};
