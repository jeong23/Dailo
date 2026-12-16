import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { formatDot } from '../../api/site';
import { AdminError, AdminHeader, card, timeAgo } from './AdminLayout';
import { MemberRow } from './adminTypes';

// 회원 목록 — 계정 정보(아이디·이름·가입·최근 접속·탈퇴 상태)만. 가계부 등 개인 기록은 보지 않음
// 권한 변경 기능 없음: 관리자는 DB에서만 지정 (가입·수정 API 권한 상승을 막은 규칙과 같게)

type Status = 'all' | 'active' | 'withdrawn' | 'admin';
const STATUS: { key: Status; label: string }[] = [
  { key: 'all', label: '전체' }, { key: 'active', label: '이용 중' }, { key: 'withdrawn', label: '탈퇴 예정' }, { key: 'admin', label: '관리자' },
];

const daysLeft = (iso: string | null) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000)) : 0);

const StatusBadge = ({ m }: { m: MemberRow }) => m.deletedAt
  ? <span className="rounded-full px-3 py-1 text-xs font-medium bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300 whitespace-nowrap">탈퇴 예정 D-{daysLeft(m.purgeAt)}</span>
  : <span className="rounded-full px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300 whitespace-nowrap">이용 중</span>;

const RoleBadge = ({ role }: { role: string }) => role === 'ADMIN'
  ? <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-slate-900 text-white dark:bg-white dark:text-slate-900">ADMIN</span>
  : null;

// 최근 접속 점 — 7일 안 초록 / 30일 안 노랑 / 그 외 회색
const activeDot = (iso: string | null) => {
  if (!iso) return 'bg-slate-300 dark:bg-slate-600';
  const d = (Date.now() - new Date(iso).getTime()) / 86400000;
  return d <= 7 ? 'bg-emerald-500' : d <= 30 ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600';
};

export const AdminMembersPage = () => {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [rows, setRows] = useState<MemberRow[] | null>(null);
  const [err, setErr] = useState<number | undefined | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/admin/members', { params: { q, status } })
        .then(r => { setRows(r.data.data); setErr(null); })
        .catch(e => setErr(e?.response?.status));
    }, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [q, status]);

  if (err !== null) return <><AdminHeader title="회원" /><AdminError status={err} /></>;

  return (
    <>
      <AdminHeader title="회원" lead="계정 정보만 보여요. 권한(관리자)은 DB에서만 바꿀 수 있어요." />

      <div className={`${card} p-3 sm:p-4 flex flex-col sm:flex-row gap-3 sm:items-center`}>
        <label className="relative flex-1 min-w-0">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" /></svg>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="아이디·이름 검색" aria-label="회원 검색"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-transparent focus:border-primary-400 focus:bg-white dark:focus:bg-slate-900 outline-none text-sm" />
        </label>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {STATUS.map(s => (
            <button key={s.key} onClick={() => setStatus(s.key)} aria-pressed={status === s.key}
              className={`shrink-0 min-h-[40px] px-4 rounded-full text-sm font-medium transition-colors ${
                status === s.key ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200'
              }`}>{s.label}</button>
          ))}
        </div>
      </div>

      <p className="mt-4 mb-2 px-1 text-sm text-slate-500 dark:text-dark-muted">{rows ? `${rows.length}명` : '불러오는 중…'}</p>

      {/* 모바일·폴드: 카드 */}
      <ul className="lg:hidden space-y-2">
        {rows?.map(m => (
          <li key={m.id} className={`${card} p-4 flex items-center gap-3 min-w-0`}>
            <span className="relative w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold flex items-center justify-center shrink-0">
              {m.name.slice(0, 1)}
              <span className={`absolute right-0 bottom-0 w-3 h-3 rounded-full ring-2 ring-white dark:ring-dark-card ${activeDot(m.lastLoginAt)}`} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0"><b className="text-sm text-slate-900 dark:text-dark-text truncate">{m.name}</b><RoleBadge role={m.role} /></div>
              <p className="text-xs text-slate-400 truncate">@{m.username} · 가입 {formatDot(m.createdAt)} · 접속 {timeAgo(m.lastLoginAt)}</p>
            </div>
            <StatusBadge m={m} />
          </li>
        ))}
        {rows?.length === 0 && <li className={`${card} p-8 text-center text-sm text-slate-400`}>검색 결과 없음</li>}
      </ul>

      {/* 데스크탑: 표 */}
      <div className={`hidden lg:block ${card} overflow-hidden`}>
        <table className="w-full text-sm">
          <thead className="bg-slate-50/80 dark:bg-slate-800/30 text-xs font-medium text-slate-400">
            <tr>
              <th className="text-left px-5 py-3">회원</th>
              <th className="text-left px-5 py-3">아이디</th>
              <th className="text-left px-5 py-3">가입일</th>
              <th className="text-left px-5 py-3">최근 접속</th>
              <th className="text-left px-5 py-3">상태</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-dark-border/50">
            {rows?.map(m => (
              <tr key={m.id} className="hover:bg-primary-50/30 dark:hover:bg-slate-800/30">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold flex items-center justify-center">{m.name.slice(0, 1)}</span>
                    <b className="text-slate-900 dark:text-dark-text">{m.name}</b>
                    <RoleBadge role={m.role} />
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-500">@{m.username}</td>
                <td className="px-5 py-3.5 text-slate-500 tabular-nums">{formatDot(m.createdAt)}</td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300"><span className={`w-2 h-2 rounded-full ${activeDot(m.lastLoginAt)}`} />{timeAgo(m.lastLoginAt)}</span>
                </td>
                <td className="px-5 py-3.5"><StatusBadge m={m} /></td>
              </tr>
            ))}
            {rows?.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">검색 결과 없음</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
};
