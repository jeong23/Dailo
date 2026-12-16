import { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { formatDateTime } from '../../api/site';
import { Toast, useToast } from '../../components/Toast';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { AdminError, AdminHeader, card } from './AdminLayout';
import { LogRow, SettingItem } from './adminTypes';

// 기능 설정 — 자동 로그아웃 시간 / 회원가입 받기. 바꿀 때마다 사유 필수 → 변경 이력(admin_log)
// 자동 로그아웃 상한 60분 = 서버 토큰 수명 1시간 (backend AppSettingService.Key)

const warnSecOf = (min: number) => (min <= 10 ? 60 : 300);
const QUICK = [10, 15, 30, 60];

// 자동 로그아웃 흐름 그림 — 쓰는 중 → 안내 창 → 로그아웃
const IdleTimeline = ({ minutes }: { minutes: number }) => {
  const warnMin = warnSecOf(minutes) / 60;
  const warnPct = Math.max(8, (warnMin / minutes) * 100);
  return (
    <div className="mt-6" aria-hidden>
      <div className="flex h-3 rounded-full overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-400 to-emerald-500" style={{ width: `${100 - warnPct}%` }} />
        <div className="bg-gradient-to-r from-amber-400 to-rose-500" style={{ width: `${warnPct}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs">
        <span className="text-slate-500 dark:text-dark-muted">마지막 조작</span>
        <span className="text-amber-600 dark:text-amber-400 font-medium tabular-nums">{minutes - warnMin}분 · 안내 창</span>
        <span className="text-rose-500 font-bold tabular-nums">{minutes}분 · 로그아웃</span>
      </div>
    </div>
  );
};

// 회원 화면에 실제로 뜨는 안내 창 미리보기 — 남은 시간이 줄어드는 모습
const SheetPreview = ({ minutes }: { minutes: number }) => {
  const total = warnSecOf(minutes);
  const [left, setLeft] = useState(total);
  useEffect(() => { setLeft(total); }, [total]);
  useEffect(() => {
    const t = setInterval(() => setLeft(s => (s <= 1 ? total : s - 1)), 1000);
    return () => clearInterval(t);
  }, [total]);
  const R = 30, C = 2 * Math.PI * R;
  return (
    <div className="rounded-[2rem] bg-slate-900 p-2 w-[230px] mx-auto shadow-2xl ring-1 ring-white/10" aria-hidden>
      <div className="relative rounded-[1.6rem] bg-slate-200 dark:bg-slate-700 h-[300px] overflow-hidden">
        <div className="p-4 space-y-2 opacity-60 blur-[1.5px]">
          <div className="h-3 w-20 rounded bg-slate-400/60" />
          <div className="h-16 rounded-xl bg-primary-400/70" />
          <div className="h-10 rounded-xl bg-white/70" />
          <div className="h-10 rounded-xl bg-white/70" />
        </div>
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white dark:bg-dark-card p-4 text-center">
          <div className="relative w-[68px] h-[68px] mx-auto">
            <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
              <circle cx="36" cy="36" r={R} fill="none" strokeWidth="5" className="stroke-rose-100 dark:stroke-rose-500/20" />
              <circle cx="36" cy="36" r={R} fill="none" stroke="#f43f5e" strokeWidth="5" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - left / total)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-rose-500">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-dark-text">곧 자동 로그아웃돼요</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{minutes}분 동안 사용하지 않으면 로그아웃돼요.</p>
          <div className="mt-3 flex gap-1.5 text-[11px]">
            <span className="flex-1 rounded-lg border border-slate-200 dark:border-dark-border py-2 text-slate-500">로그아웃</span>
            <span className="flex-1 rounded-lg bg-primary-600 py-2 font-bold text-white">계속 사용하기</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ReasonDialog = ({ title, confirmLabel, onCancel, onConfirm }: { title: string; confirmLabel: string; onCancel: () => void; onConfirm: (reason: string) => Promise<void> }) => {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEscapeKey(true, onCancel);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="reason-title" onClick={onCancel}>
      <form className="bg-white dark:bg-dark-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 max-h-[92dvh] overflow-y-auto overscroll-contain animate-sheet-up sm:animate-rise-in"
        onClick={e => e.stopPropagation()}
        onSubmit={async e => { e.preventDefault(); if (!reason.trim()) return; setBusy(true); await onConfirm(reason.trim()); setBusy(false); }}>
        <h3 id="reason-title" className="text-lg font-bold text-slate-900 dark:text-dark-text">{title}</h3>
        <label className="block mt-4">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">변경 사유 (필수)</span>
          <input autoFocus value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="사유를 입력하세요"
            className="mt-2 w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-slate-900 focus:border-primary-500 outline-none" />
        </label>
        <p className="mt-2 text-xs text-slate-400">바꾼 사람·시각·사유가 변경 이력에 남아요.</p>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-200 font-medium">취소</button>
          <button type="submit" disabled={!reason.trim() || busy} className="flex-1 min-h-[44px] rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-bold">{busy ? '저장 중…' : confirmLabel}</button>
        </div>
      </form>
    </div>
  );
};

export const AdminSettingsPage = () => {
  const [items, setItems] = useState<SettingItem[] | null>(null);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [err, setErr] = useState<number | undefined | null>(null);
  const [minutes, setMinutes] = useState(60);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [toggle, setToggle] = useState<{ key: string; label: string; next: boolean } | null>(null);
  const { toast, show } = useToast();

  const apply = useCallback((list: SettingItem[]) => {
    setItems(list);
    const idle = list.find(s => s.key === 'idle_minutes');
    if (idle) setMinutes(Number(idle.value));
  }, []);

  const loadLogs = useCallback(() => {
    api.get('/admin/logs', { params: { limit: 200 } })
      .then(r => setLogs((r.data.data as LogRow[]).filter(l => l.action === 'SETTING_CHANGE').slice(0, 6))).catch(() => {});
  }, []);

  useEffect(() => {
    api.get('/admin/settings').then(r => { apply(r.data.data); setErr(null); }).catch(e => setErr(e?.response?.status));
    loadLogs();
  }, [apply, loadLogs]);

  const change = async (key: string, value: string, why: string) => {
    try {
      const r = await api.put(`/admin/settings/${key}`, { value, reason: why });
      apply(r.data.data);
      loadLogs();
      show('저장했어요. 회원 화면에 바로 반영돼요.');
      return true;
    } catch (e: any) {
      show(e?.response?.data?.message || '저장하지 못했어요.', 'error');
      return false;
    }
  };

  if (err !== null) return <><AdminHeader title="기능 설정" /><AdminError status={err} /></>;
  if (!items) return <><AdminHeader title="기능 설정" /><div className={`${card} h-80 animate-pulse`} /></>;

  const idle = items.find(s => s.key === 'idle_minutes');
  const signup = items.find(s => s.key === 'signup_open');
  const savedMinutes = Number(idle?.value ?? 60);
  const min = idle?.min ?? 5, max = idle?.max ?? 60;
  const dirty = minutes !== savedMinutes;

  return (
    <>
      <AdminHeader title="기능 설정" lead={<>바꾸면 바로 반영돼요.<br className="sm:hidden" /> 바꾼 사람·시각·사유가 변경 이력에 남아요.</>} />

      {/* 자동 로그아웃 */}
      <section className={`${card} overflow-hidden`}>
        <div className="grid lg:grid-cols-[1fr_300px]">
          <div className="p-6 sm:p-8 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300 text-xs font-bold px-3 py-1">⏰ 보안</span>
            <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-dark-text">{idle?.label}</h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-dark-muted leading-relaxed">{idle?.description} 관리자·회원 화면 공통이에요.</p>

            <div className="mt-6 flex items-end gap-3">
              <p className="text-5xl font-extrabold tabular-nums text-slate-900 dark:text-dark-text">{minutes}</p>
              <p className="pb-1.5 text-lg font-semibold text-slate-500">분</p>
              {dirty && <span className="mb-2 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300 text-xs font-semibold px-2.5 py-1">저장 전 · 지금 {savedMinutes}분</span>}
            </div>
            <input type="range" min={min} max={max} step={5} value={minutes} onChange={e => setMinutes(Number(e.target.value))}
              aria-label="자동 로그아웃 시간(분)" className="mt-4 w-full accent-primary-600 h-2 cursor-pointer" />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK.map(q => (
                <button key={q} type="button" onClick={() => setMinutes(q)} aria-pressed={minutes === q}
                  className={`min-h-[40px] px-4 rounded-full text-sm font-medium ${minutes === q ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                  {q}분
                </button>
              ))}
            </div>

            <IdleTimeline minutes={minutes} />

            <form className="mt-6 flex flex-col sm:flex-row gap-2" onSubmit={async e => {
              e.preventDefault();
              if (!dirty || !reason.trim()) return;
              setSaving(true);
              if (await change('idle_minutes', String(minutes), reason.trim())) setReason('');
              setSaving(false);
            }}>
              <input value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="사유를 입력하세요" aria-label="변경 사유"
                className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-slate-900 focus:border-primary-500 outline-none" />
              <button type="submit" disabled={!dirty || !reason.trim() || saving}
                className="min-h-[48px] px-6 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-bold">{saving ? '저장 중…' : '저장'}</button>
            </form>
            <p className="mt-3 text-xs text-slate-400">최대 {max}분 — 로그인 토큰 수명이 1시간이라, 더 길면 쉬는 동안 토큰이 먼저 끝나요.</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900/40 p-6 sm:p-8 flex flex-col items-center justify-center border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-dark-border">
            <p className="text-xs font-semibold text-slate-500 dark:text-dark-muted mb-4">회원 화면 미리보기</p>
            <SheetPreview minutes={minutes} />
            <p className="mt-4 text-xs text-slate-400 text-center">끝나기 {warnSecOf(minutes) / 60}분 전부터 이 창이 떠요.</p>
          </div>
        </div>
      </section>

      {/* 회원가입 받기 */}
      {signup && (
        <section className={`${card} mt-4 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5`}>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300 text-xs font-bold px-3 py-1">👋 가입</span>
            <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-dark-text">{signup.label}</h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-dark-muted leading-relaxed">{signup.description}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className={`text-sm font-bold ${signup.value === 'true' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>{signup.value === 'true' ? '받는 중' : '중단'}</span>
            <button type="button" role="switch" aria-checked={signup.value === 'true'} aria-label={signup.label}
              onClick={() => setToggle({ key: signup.key, label: signup.label, next: signup.value !== 'true' })}
              className={`relative w-14 h-8 rounded-full transition-colors ${signup.value === 'true' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
              <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all ${signup.value === 'true' ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        </section>
      )}

      {/* 설정 변경 이력 */}
      <section className={`${card} mt-4 p-6 sm:p-8`}>
        <h2 className="font-bold text-slate-900 dark:text-dark-text">최근 설정 변경</h2>
        {logs.length === 0 ? <p className="mt-4 text-sm text-slate-400">아직 바꾼 적이 없어요. 지금은 기본값이에요.</p> : (
          <ol className="mt-5 relative pl-6 space-y-5">
            <span className="absolute left-[7px] top-1 bottom-1 w-0.5 bg-slate-100 dark:bg-slate-800" aria-hidden />
            {logs.map(l => (
              <li key={l.id} className="relative min-w-0">
                <span className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-amber-400 ring-4 ring-white dark:ring-dark-card" aria-hidden />
                <p className="text-sm text-slate-900 dark:text-dark-text"><b>{l.target}</b> <span className="tabular-nums">{l.detail}</span></p>
                <p className="text-sm text-slate-500 dark:text-dark-muted break-words">“{l.reason}”</p>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">{formatDateTime(l.createdAt)} · @{l.adminUsername}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {toggle && (
        <ReasonDialog
          title={`${toggle.label} — ${toggle.next ? 'ON으로 켜기' : 'OFF로 끄기'}`}
          confirmLabel={toggle.next ? '켜기' : '끄기'}
          onCancel={() => setToggle(null)}
          onConfirm={async why => { if (await change(toggle.key, String(toggle.next), why)) setToggle(null); }}
        />
      )}
      <Toast toast={toast} />
    </>
  );
};
