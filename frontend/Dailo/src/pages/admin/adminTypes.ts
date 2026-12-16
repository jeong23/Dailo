import { PublicConfig } from '../../api/site';

// /api/admin/** 응답 타입 (백엔드 SiteDto)

export interface MemberRow {
  id: number;
  username: string;
  name: string;
  role: string;
  createdAt: string | null;
  lastLoginAt: string | null;
  deletedAt: string | null;
  purgeAt: string | null;
}

export interface LogRow {
  id: number;
  adminUsername: string;
  action: 'NOTICE_CREATE' | 'NOTICE_UPDATE' | 'NOTICE_DELETE' | 'SETTING_CHANGE' | string;
  target: string | null;
  detail: string | null;
  reason: string | null;
  createdAt: string;
}

export interface Dashboard {
  totalMembers: number;
  newThisMonth: number;
  activeLast7Days: number;
  withdrawnPending: number;
  publishedNotices: number;
  signups: { month: string; count: number }[];
  usage: Record<string, number>;
  recentMembers: MemberRow[];
  recentLogs: LogRow[];
  config: PublicConfig;
}

export interface SettingItem {
  key: string;
  label: string;
  description: string;
  value: string;
  type: 'BOOLEAN' | 'MINUTES';
  min: number | null;
  max: number | null;
  updatedAt: string | null;
}

export const ACTION_LABEL: Record<string, { label: string; cls: string }> = {
  NOTICE_CREATE: { label: '공지 작성', cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300' },
  NOTICE_UPDATE: { label: '공지 수정', cls: 'bg-primary-50 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300' },
  NOTICE_DELETE: { label: '공지 삭제', cls: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300' },
  SETTING_CHANGE: { label: '설정 변경', cls: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300' },
};
