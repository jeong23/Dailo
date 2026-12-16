import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios';
import { formatDateTime } from '../../api/site';
import { AdminError, AdminHeader, card } from './AdminLayout';
import { ACTION_LABEL, LogRow } from './adminTypes';

// 변경 이력 — 관리자가 한 일(공지 작성·수정·삭제, 설정 변경)을 날짜별로. 최근 500건

type Filter = 'ALL' | 'NOTICE' | 'SETTING';

export const AdminLogsPage = () => {
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [err, setErr] = useState<number | undefined | null>(null);
  const [filter, setFilter] = useState<Filter>('ALL');

  useEffect(() => {
    api.get('/admin/logs', { params: { limit: 500 } }).then(r => setRows(r.data.data)).catch(e => setErr(e?.response?.status));
  }, []);

  // 날짜별 묶음
  const groups = useMemo(() => {
    const list = (rows ?? []).filter(l => filter === 'ALL' || l.action.startsWith(filter));
    const map = new Map<string, LogRow[]>();
    list.forEach(l => {
      const d = l.createdAt.slice(0, 10);
      map.set(d, [...(map.get(d) ?? []), l]);
    });
    return Array.from(map.entries());
  }, [rows, filter]);

  if (err !== null) return <><AdminHeader title="변경 이력" /><AdminError status={err} /></>;

  const dayLabel = (ymd: string) => {
    const [y, m, d] = ymd.split('-').map(Number);
    const w = '일월화수목금토'[new Date(y, m - 1, d).getDay()];
    return `${m}월 ${d}일 (${w})`;
  };

  return (
    <>
      <AdminHeader title="변경 이력" lead="누가·언제·무엇을·왜 바꿨는지 남아요. 이력은 지우거나 고칠 수 없어요." />

      <div className="flex gap-1.5 mb-5 overflow-x-auto no-scrollbar">
        {([['ALL', '전체'], ['NOTICE', '공지'], ['SETTING', '설정']] as [Filter, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
            className={`shrink-0 min-h-[40px] px-4 rounded-full text-sm font-medium ${filter === k ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white dark:bg-dark-card text-slate-600 dark:text-slate-300 shadow-[0_1px_8px_rgba(0,0,0,0.06)] dark:shadow-none'}`}>
            {l}
          </button>
        ))}
      </div>

      {rows === null && <div className={`${card} h-60 animate-pulse`} />}
      {rows !== null && groups.length === 0 && (
        <div className={`${card} p-12 text-center`}>
          <p className="text-4xl" aria-hidden>🗂️</p>
          <p className="mt-3 font-bold text-slate-900 dark:text-dark-text">이력이 없어요</p>
          <p className="mt-1 text-sm text-slate-500">공지를 올리거나 설정을 바꾸면 여기에 쌓여요.</p>
        </div>
      )}

      <div className="space-y-6">
        {groups.map(([day, list]) => (
          <section key={day}>
            <h2 className="px-1 mb-2 text-sm font-bold text-slate-500 dark:text-dark-muted">{dayLabel(day)}</h2>
            <ul className={`${card} divide-y divide-slate-50 dark:divide-dark-border/50`}>
              {list.map(l => (
                <li key={l.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-5 min-w-0">
                  <span className="text-xs text-slate-400 tabular-nums sm:w-12 sm:pt-1 shrink-0">{formatDateTime(l.createdAt).slice(11)}</span>
                  <span className={`self-start rounded-full px-3 py-1 text-xs font-medium shrink-0 ${ACTION_LABEL[l.action]?.cls ?? 'bg-slate-100 text-slate-600'}`}>{ACTION_LABEL[l.action]?.label ?? l.action}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900 dark:text-dark-text break-words"><b>{l.target}</b>{l.detail && <> · {l.detail}</>}</p>
                    {l.reason && <p className="mt-1 text-sm text-slate-500 dark:text-dark-muted break-words">사유: {l.reason}</p>}
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">@{l.adminUsername}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
};
