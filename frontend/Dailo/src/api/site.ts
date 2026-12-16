import { useEffect, useState } from 'react';
import api from './axios';

// 대표 홈페이지·관리자 공용 타입 + 공개 API (/api/public/**, 로그인 불필요)

export interface PublicConfig {
  idleMinutes: number;
  signupOpen: boolean;
}

export type NoticeCategory = 'NOTICE' | 'UPDATE' | 'EVENT';

export interface Notice {
  id: number;
  category: NoticeCategory;
  title: string;
  body: string;
  pinned: boolean;
  published: boolean;
  popup: boolean;
  author: string | null;
  createdAt: string;
  updatedAt: string;
}

export const NOTICE_CATEGORY: Record<NoticeCategory, { label: string; badge: string }> = {
  NOTICE: { label: '공지', badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  UPDATE: { label: '업데이트', badge: 'bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300' },
  EVENT: { label: '이벤트', badge: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300' },
};

export const DEFAULT_CONFIG: PublicConfig = { idleMinutes: 60, signupOpen: true };

// 서버 설정은 탭마다 한 번만 받음 (홈페이지·로그인·세션 타이머가 같이 씀)
let configPromise: Promise<PublicConfig> | null = null;
export const fetchPublicConfig = (): Promise<PublicConfig> => {
  if (!configPromise) {
    configPromise = api.get('/public/config')
      .then(res => ({ ...DEFAULT_CONFIG, ...(res.data?.data ?? {}) }))
      .catch(() => { configPromise = null; return DEFAULT_CONFIG; });
  }
  return configPromise;
};

export const usePublicConfig = (): PublicConfig => {
  const [config, setConfig] = useState<PublicConfig>(DEFAULT_CONFIG);
  useEffect(() => {
    let alive = true;
    fetchPublicConfig().then(c => { if (alive) setConfig(c); });
    return () => { alive = false; };
  }, []);
  return config;
};

export const fetchNotices = async (limit = 20): Promise<Notice[]> => {
  const res = await api.get('/public/notices', { params: { limit } });
  return res.data?.data ?? [];
};

// "2026-12-16T10:20:00" → "2026.12.16"
export const formatDot = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10).replace(/-/g, '.') : '-';

// "2026-12-16T10:20:00" → "2026.12.16 10:20"
export const formatDateTime = (iso: string | null | undefined) =>
  iso ? `${formatDot(iso)} ${iso.slice(11, 16)}` : '-';
