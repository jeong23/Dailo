import { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { formatDot, Notice, NOTICE_CATEGORY, NoticeCategory } from '../../api/site';
import { Toast, useToast } from '../../components/Toast';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { AdminError, AdminHeader, card } from './AdminLayout';
import { useConfirm } from '../../components/ConfirmDialog';

// 공지 관리 — 홈페이지 '소식'과 앱 팝업에 나가는 글. 작성·수정·삭제는 변경 이력에 남음

type Form = { id?: number; category: NoticeCategory; title: string; body: string; pinned: boolean; published: boolean; popup: boolean };
const EMPTY: Form = { category: 'NOTICE', title: '', body: '', pinned: false, published: true, popup: false };

const Switch = ({ on, onChange, label, desc }: { on: boolean; onChange: (v: boolean) => void; label: string; desc: string }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
    className="w-full flex items-center gap-3 min-h-[56px] px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-left">
    <span className="min-w-0 flex-1"><b className="block text-sm text-slate-900 dark:text-dark-text">{label}</b><span className="text-xs text-slate-500 dark:text-dark-muted">{desc}</span></span>
    <span className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${on ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
      <span className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} />
    </span>
  </button>
);

const Editor = ({ initial, onClose, onSaved }: { initial: Form; onClose: () => void; onSaved: (msg: string) => void }) => {
  const [f, setF] = useState<Form>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEscapeKey(true, onClose);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(p => ({ ...p, [k]: v }));
  const valid = f.title.trim().length > 0 && f.title.length <= 100 && f.body.trim().length > 0 && f.body.length <= 5000;

  const save = async () => {
    if (!valid) return;
    setSaving(true); setError('');
    const body = { category: f.category, title: f.title, body: f.body, pinned: f.pinned, published: f.published, popup: f.popup };
    try {
      if (f.id) await api.put(`/admin/notices/${f.id}`, body); else await api.post('/admin/notices', body);
      onSaved(f.id ? '공지를 고쳤어요.' : '공지를 올렸어요.');
    } catch (e: any) {
      setError(e?.response?.data?.message || '저장하지 못했어요.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="notice-editor-title" onClick={onClose}>
      <div className="bg-white dark:bg-dark-card w-full sm:max-w-4xl rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain animate-sheet-up sm:animate-rise-in"
        onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-dark-card/95 backdrop-blur px-6 pt-5 pb-4 border-b border-slate-100 dark:border-dark-border flex items-center justify-between">
          <h2 id="notice-editor-title" className="text-lg font-bold text-slate-900 dark:text-dark-text">{f.id ? '공지 고치기' : '새 공지'}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="p-6 grid lg:grid-cols-[1fr_320px] gap-6">
          <div className="space-y-4 min-w-0">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">분류</p>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
                {(Object.keys(NOTICE_CATEGORY) as NoticeCategory[]).map(c => (
                  <button key={c} type="button" onClick={() => set('category', c)} aria-pressed={f.category === c}
                    className={`min-h-[40px] rounded-xl text-sm font-medium transition-colors ${f.category === c ? 'bg-white dark:bg-dark-card text-slate-900 dark:text-white shadow' : 'text-slate-500'}`}>
                    {NOTICE_CATEGORY[c].label}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="flex justify-between text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">제목 <span className="font-normal text-slate-400 tabular-nums">{f.title.length}/100</span></span>
              <input value={f.title} onChange={e => set('title', e.target.value)} maxLength={100} placeholder="예: 12월 업데이트 — 순자산 추이가 생겼어요"
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-slate-900 focus:border-primary-500 outline-none" />
            </label>
            <label className="block">
              <span className="flex justify-between text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">내용 <span className="font-normal text-slate-400 tabular-nums">{f.body.length}/5000</span></span>
              <textarea value={f.body} onChange={e => set('body', e.target.value)} maxLength={5000} rows={9} placeholder="줄바꿈은 그대로 보여요."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-slate-900 focus:border-primary-500 outline-none leading-7 themed-scrollbar" />
            </label>
            <div className="space-y-2">
              <Switch on={f.published} onChange={v => set('published', v)} label="게시" desc="끄면 홈페이지·앱 어디에도 안 보여요 (임시 저장)" />
              <Switch on={f.pinned} onChange={v => set('pinned', v)} label="맨 위 고정" desc="소식 목록 맨 위에 '고정'으로" />
              <Switch on={f.popup} onChange={v => set('popup', v)} label="앱에 팝업으로 띄우기" desc="로그인한 회원에게 한 번 보여요 ('다시 보지 않기' 가능)" />
            </div>
          </div>

          {/* 미리보기 — 앱 팝업 모양 */}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">앱 팝업 미리보기</p>
            <div className="rounded-3xl bg-slate-900/80 p-4 lg:sticky lg:top-24">
              <div className="rounded-2xl bg-white dark:bg-dark-card overflow-hidden shadow-2xl">
                <div className="p-5">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${NOTICE_CATEGORY[f.category].badge}`}>{NOTICE_CATEGORY[f.category].label}</span>
                  <p className="mt-3 font-bold text-slate-900 dark:text-dark-text break-keep">{f.title || '제목'}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words line-clamp-6">{f.body || '내용이 여기에 보여요.'}</p>
                </div>
                <div className="flex border-t border-slate-100 dark:border-dark-border text-xs">
                  <span className="flex-1 py-3 text-center text-slate-500">다시 보지 않기</span>
                  <span className="flex-1 py-3 text-center font-bold text-primary-600 border-l border-slate-100 dark:border-dark-border">닫기</span>
                </div>
              </div>
              {!f.popup && <p className="mt-3 text-center text-xs text-slate-400">팝업이 꺼져 있어 소식 목록에만 보여요.</p>}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white/95 dark:bg-dark-card/95 backdrop-blur px-6 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4 border-t border-slate-100 dark:border-dark-border flex items-center gap-3">
          {error && <p className="text-sm text-rose-500 flex-1 min-w-0 truncate">{error}</p>}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-200 font-medium">취소</button>
            <button type="button" onClick={save} disabled={!valid || saving}
              className="min-h-[44px] px-6 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-bold">
              {saving ? '저장 중…' : f.id ? '고치기' : '올리기'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminNoticesPage = () => {
  const [items, setItems] = useState<Notice[] | null>(null);
  const [err, setErr] = useState<number | undefined | null>(null);
  const [editing, setEditing] = useState<Form | null>(null);
  const { toast, show } = useToast();
  const confirm = useConfirm();

  const load = useCallback(() => {
    api.get('/admin/notices').then(r => { setItems(r.data.data); setErr(null); }).catch(e => setErr(e?.response?.status));
  }, []);
  useEffect(load, [load]);

  const remove = async (n: Notice) => {
    if (!(await confirm({ title: '공지를 지울까요?', message: <><b className="text-slate-700 dark:text-slate-200">{n.title}</b><br />지운 공지는 되돌릴 수 없고, 홈·소식·팝업에서 바로 사라져요.</>, confirmText: '지우기', tone: 'danger' }))) return;
    try { await api.delete(`/admin/notices/${n.id}`); show('공지를 지웠어요.'); load(); }
    catch (e: any) { show(e?.response?.data?.message || '지우지 못했어요.', 'error'); }
  };

  if (err !== null) return <><AdminHeader title="공지 관리" /><AdminError status={err} /></>;

  const addBtn = (
    <button type="button" onClick={() => setEditing({ ...EMPTY })}
      className="inline-flex items-center gap-1.5 min-h-[44px] rounded-full px-5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-lg shadow-primary-600/20">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeWidth={2.5} d="M12 5v14M5 12h14" /></svg>
      새 공지
    </button>
  );

  const Flags = ({ n }: { n: Notice }) => (
    <span className="flex flex-wrap gap-1">
      {!n.published && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-500 dark:bg-slate-800">비공개</span>}
      {n.pinned && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">고정</span>}
      {n.popup && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">팝업</span>}
    </span>
  );

  const toForm = (n: Notice): Form => ({ id: n.id, category: n.category, title: n.title, body: n.body, pinned: n.pinned, published: n.published, popup: n.popup });

  return (
    <>
      <AdminHeader title="공지 관리" lead="홈페이지 '소식'과 앱 팝업에 나가는 글이에요." right={addBtn} />

      {items === null && <div className={`${card} h-48 animate-pulse`} />}
      {items?.length === 0 && (
        <div className={`${card} p-12 text-center`}>
          <p className="text-4xl" aria-hidden>📣</p>
          <p className="mt-3 font-bold text-slate-900 dark:text-dark-text">아직 공지가 없어요</p>
          <p className="mt-1 text-sm text-slate-500">첫 소식을 올려 보세요. 홈페이지에 바로 보여요.</p>
        </div>
      )}

      {/* 모바일: 카드 */}
      <ul className="lg:hidden space-y-2">
        {items?.map(n => (
          <li key={n.id} className={`${card} p-4 min-w-0`}>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${NOTICE_CATEGORY[n.category]?.badge}`}>{NOTICE_CATEGORY[n.category]?.label}</span>
              <Flags n={n} />
            </div>
            <p className="mt-2 font-semibold text-slate-900 dark:text-dark-text truncate">{n.title}</p>
            <p className="text-xs text-slate-400 tabular-nums mt-0.5">{formatDot(n.createdAt)} · {n.author ?? '-'}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setEditing(toForm(n))} className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200">고치기</button>
              <button onClick={() => remove(n)} className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10">삭제</button>
            </div>
          </li>
        ))}
      </ul>

      {/* 데스크탑: 표 */}
      {!!items?.length && (
        <div className={`hidden lg:block ${card} overflow-hidden`}>
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 dark:bg-slate-800/30 text-xs font-medium text-slate-400">
              <tr>
                <th className="text-left px-5 py-3 w-28">분류</th>
                <th className="text-left px-5 py-3">제목</th>
                <th className="text-left px-5 py-3 w-40">표시</th>
                <th className="text-left px-5 py-3 w-32">작성</th>
                <th className="px-5 py-3 w-36" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-dark-border/50">
              {items.map(n => (
                <tr key={n.id} className="hover:bg-primary-50/30 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-3.5"><span className={`rounded-full px-3 py-1 text-xs font-medium ${NOTICE_CATEGORY[n.category]?.badge}`}>{NOTICE_CATEGORY[n.category]?.label}</span></td>
                  <td className="px-5 py-3.5 max-w-0"><p className={`font-medium truncate ${n.published ? 'text-slate-900 dark:text-dark-text' : 'text-slate-400'}`}>{n.title}</p></td>
                  <td className="px-5 py-3.5"><Flags n={n} /></td>
                  <td className="px-5 py-3.5 text-slate-500 tabular-nums">{formatDot(n.createdAt)}</td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <button onClick={() => setEditing(toForm(n))} className="min-h-[36px] px-3 rounded-lg text-sm font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20">고치기</button>
                    <button onClick={() => remove(n)} className="min-h-[36px] px-3 rounded-lg text-sm font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10">삭제</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <Editor initial={editing} onClose={() => setEditing(null)} onSaved={msg => { setEditing(null); show(msg); load(); }} />}
      <Toast toast={toast} />
    </>
  );
};
