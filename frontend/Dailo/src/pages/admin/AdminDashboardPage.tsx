import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../api/axios';
import { formatDateTime } from '../../api/site';
import { useTheme } from '../../utils/theme';
import { AdminError, AdminHeader, card, timeAgo } from './AdminLayout';
import { ACTION_LABEL, Dashboard } from './adminTypes';

// 관리자 대시보드 — 회원 KPI 4개 + 최근 6개월 가입 + 기능별 이용(전체 합계) + 최근 가입·변경 이력
// 회원별 금융 데이터는 없음 (이용 현황은 회원 구분 없는 행 수)

const Kpi = ({ label, value, sub, tone }: { label: string; value: number; sub: string; tone: string }) => (
  <div className={`${card} p-5 relative overflow-hidden min-w-0`}>
    <span className={`absolute -right-6 -top-6 w-20 h-20 rounded-full opacity-15 ${tone}`} aria-hidden />
    <p className="text-sm text-slate-500 dark:text-dark-muted">{label}</p>
    <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-dark-text">{value.toLocaleString('ko-KR')}</p>
    <p className="mt-1 text-xs text-slate-400 truncate">{sub}</p>
  </div>
);

export const AdminDashboardPage = () => {
  const { isDark } = useTheme();
  const [data, setData] = useState<Dashboard | null>(null);
  const [status, setStatus] = useState<number | undefined>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.get('/admin/dashboard').then(r => setData(r.data.data)).catch(e => { setStatus(e?.response?.status); setFailed(true); });
  }, []);

  if (failed) return <><AdminHeader title="대시보드" /><AdminError status={status} /></>;
  if (!data) return (
    <>
      <AdminHeader title="대시보드" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[0, 1, 2, 3].map(i => <div key={i} className={`${card} h-32 animate-pulse`} />)}</div>
    </>
  );

  const usage = Object.entries(data.usage);
  const usageMax = Math.max(1, ...usage.map(([, v]) => v));
  const signups = data.signups.map(s => ({ ...s, label: `${Number(s.month.slice(5))}월` }));
  const axis = '#94a3b8';

  return (
    <>
      <AdminHeader title="대시보드" lead="회원과 서비스 이용 흐름을 한눈에 봐요. 회원 개인의 가계부·일기 내용은 여기 나오지 않아요." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Kpi label="전체 회원" value={data.totalMembers} sub="탈퇴 예정 제외" tone="bg-primary-500" />
        <Kpi label="이번 달 가입" value={data.newThisMonth} sub="달력 월 기준" tone="bg-emerald-500" />
        <Kpi label="최근 7일 접속" value={data.activeLast7Days} sub={`전체의 ${data.totalMembers ? Math.round((data.activeLast7Days / data.totalMembers) * 100) : 0}%`} tone="bg-violet-500" />
        <Kpi label="탈퇴 예정" value={data.withdrawnPending} sub="30일 뒤 자동 삭제" tone="bg-rose-500" />
      </div>

      <div className="mt-4 grid lg:grid-cols-[1.4fr_1fr] gap-4">
        <section className={`${card} p-5 sm:p-6 min-w-0`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-dark-text">가입 추이</h2>
            <span className="text-xs text-slate-400">최근 6개월</span>
          </div>
          <div className="h-56 mt-4 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={signups} barCategoryGap="30%">
                <CartesianGrid vertical={false} stroke={isDark ? '#334155' : '#f1f5f9'} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: axis, fontSize: 12 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} tick={{ fill: axis, fontSize: 12 }} />
                <Tooltip cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.12)', background: isDark ? '#1e293b' : '#fff' }}
                  formatter={(v: number) => [`${v}명`, '가입']} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} fill="rgb(var(--primary-500))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={`${card} p-5 sm:p-6 min-w-0`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-dark-text">기능별 이용</h2>
            <span className="text-xs text-slate-400">전체 기록 수</span>
          </div>
          <ul className="mt-4 space-y-3">
            {usage.map(([label, v]) => (
              <li key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-600 dark:text-slate-300">{label}</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-dark-text">{v.toLocaleString('ko-KR')}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-primary-400 to-primary-600" style={{ width: `${Math.max(2, (v / usageMax) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-4 grid lg:grid-cols-3 gap-4">
        <section className={`${card} p-5 sm:p-6 min-w-0`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-dark-text">최근 가입</h2>
            <Link to="/admin/members" className="inline-flex items-center min-h-[36px] text-sm text-primary-600 dark:text-primary-400 font-medium">전체 →</Link>
          </div>
          <ul className="mt-3 divide-y divide-slate-50 dark:divide-dark-border/50">
            {data.recentMembers.length === 0 && <li className="py-6 text-center text-sm text-slate-400">회원이 없어요.</li>}
            {data.recentMembers.map(m => (
              <li key={m.id} className="py-3 flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-bold flex items-center justify-center shrink-0">{m.name.slice(0, 1)}</span>
                <span className="min-w-0 flex-1">
                  <b className="block text-sm text-slate-900 dark:text-dark-text truncate">{m.name}</b>
                  <span className="text-xs text-slate-400 truncate block">@{m.username}</span>
                </span>
                <span className="text-xs text-slate-400 shrink-0">{timeAgo(m.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${card} p-5 sm:p-6 min-w-0`}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-dark-text">최근 변경 이력</h2>
            <Link to="/admin/logs" className="inline-flex items-center min-h-[36px] text-sm text-primary-600 dark:text-primary-400 font-medium">전체 →</Link>
          </div>
          <ul className="mt-3 space-y-3">
            {data.recentLogs.length === 0 && <li className="py-6 text-center text-sm text-slate-400">아직 변경 이력이 없어요.</li>}
            {data.recentLogs.map(l => (
              <li key={l.id} className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${ACTION_LABEL[l.action]?.cls ?? 'bg-slate-100 text-slate-600'}`}>{ACTION_LABEL[l.action]?.label ?? l.action}</span>
                  <span className="text-xs text-slate-400 tabular-nums">{formatDateTime(l.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 truncate">{l.target} · {l.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-slate-950 text-white p-5 sm:p-6 min-w-0 relative overflow-hidden">
          <span className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-primary-500/30 blur-2xl" aria-hidden />
          <h2 className="font-bold relative">지금 서비스 설정</h2>
          <dl className="mt-4 space-y-3 relative">
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
              <dt className="text-sm text-slate-300">자동 로그아웃</dt>
              <dd className="font-bold tabular-nums">{data.config.idleMinutes}분</dd>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
              <dt className="text-sm text-slate-300">회원가입</dt>
              <dd className={`text-sm font-bold ${data.config.signupOpen ? 'text-emerald-300' : 'text-rose-300'}`}>{data.config.signupOpen ? '받는 중' : '중단'}</dd>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
              <dt className="text-sm text-slate-300">게시 중인 공지</dt>
              <dd className="font-bold tabular-nums">{data.publishedNotices}개</dd>
            </div>
          </dl>
          <Link to="/admin/settings" className="relative mt-4 inline-flex items-center min-h-[44px] px-4 rounded-full bg-white text-slate-900 text-sm font-semibold">설정 바꾸기</Link>
        </section>
      </div>
    </>
  );
};
