-- 대표 홈페이지 + 관리자 페이지 (2026-12-16)
-- 회원 최근 접속 — 로그인할 때 기록 (관리자 대시보드 '최근 7일 접속')
ALTER TABLE `member` ADD COLUMN `last_login_at` datetime(6) DEFAULT NULL;

-- 공지사항 — 홈페이지 '소식'에 보이고, popup=1이면 앱에 들어왔을 때 한 번 띄움
CREATE TABLE `notice` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `category` varchar(20) NOT NULL DEFAULT 'NOTICE',
  `title` varchar(100) NOT NULL,
  `body` text NOT NULL,
  `pinned` bit(1) NOT NULL DEFAULT b'0',
  `published` bit(1) NOT NULL DEFAULT b'1',
  `popup` bit(1) NOT NULL DEFAULT b'0',
  `author` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notice_published` (`published`, `pinned`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 서비스 설정 (자동 로그아웃 시간, 회원가입 허용 등) — 키 하나에 값 하나
CREATE TABLE `app_setting` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `setting_key` varchar(50) NOT NULL,
  `setting_value` varchar(500) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_app_setting_key` (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 관리자 변경 이력 — 누가·언제·무엇을·왜. 회원 FK 없음(아이디 문자열) — 탈퇴 파기와 무관하게 남김
CREATE TABLE `admin_log` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `admin_username` varchar(50) NOT NULL,
  `action` varchar(50) NOT NULL,
  `target` varchar(200) DEFAULT NULL,
  `detail` varchar(500) DEFAULT NULL,
  `reason` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_admin_log_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
