# API 엔드포인트 전체 목록 (참고자료)

> 새 엔드포인트 추가/변경 시 이 파일도 함께 갱신할 것.
>
> 플래너(daily-plans / todo-items / time-box / time-box-blocks)는 JWT의 로그인 회원 기준으로만 조회·저장된다 (memberId 파라미터 없음).
> 다른 회원의 {id}로 PUT/DELETE 하면 400 "…을(를) 찾을 수 없습니다: {id}".

- POST       /api/auth/login                        ← JWT 로그인 (token, memberId, name, salaryDay 반환)
                                                       탈퇴 유예 중이면 409 data {code: WITHDRAWN, purgeAt} — body restore:true로 복구 후 로그인
- POST       /api/members                           ← 회원가입 (permitAll — 아이디 소문자 4~20자, 비밀번호 영문+숫자 8자+, 이름 1~30자 검증, 실패 400)
- GET/PUT    /api/members/{id}                      ← 조회 / 수정 (authenticated)
- DELETE     /api/members/{id}                      ← 탈퇴 (본인만) — 30일 유예 후 MemberPurgeJob이 모든 데이터 삭제, data = 삭제 예정 시각
- GET        /api/export/items                      ← 내보내기 체크 목록 [{key, label, description, rows}] (로그인 회원 기준 행 수)
- GET        /api/export?items=ledger,invest        ← 고른 묶음 CSV ZIP (application/zip, ApiResponse 아님). key: ledger/assets/invest/planner/habit/workout/profile, 모르는 key·빈 선택 400
- GET        /api/assets/snapshots                  ← 순자산 스냅샷 목록 [{settleMonth, cash, invest, savings, manual, total, capturedAt}] 정산월 오름차순
- PUT        /api/assets/snapshots/current          ← 이번 정산월 기록(덮어쓰기) {cash, invest, savings, manual} 0 이상 — 정산월은 서버가 회원 월급일(KST)로 정함
- POST       /api/monthly-budgets                   ← 내 예산 생성
- GET        /api/monthly-budgets/mine                       ← 내 예산 목록 (memberId는 토큰에서 — 예전 /member/{memberId}는 없어짐)
- GET        /api/monthly-budgets/mine/month/{settleMonth}
- GET        /api/monthly-budgets/{id}                       ← 본인 것만
- PUT/DELETE /api/monthly-budgets/{id}
- GET/POST   /api/daily-expenses
- GET        /api/daily-expenses/month/{settleMonth}
- PUT/DELETE /api/daily-expenses/{id}
- GET/POST   /api/incomes
- GET        /api/incomes/month/{settleMonth}
- PUT/DELETE /api/incomes/{id}
- POST       /api/fixed-costs (memberId는 로그인 정보 — body로 받지 않음)
- GET        /api/fixed-costs/mine, /api/fixed-costs/mine/active (금액 DESC)
- GET/PUT/DELETE /api/fixed-costs/{id} (본인 것만, 아니면 not-found)
- GET        /api/categories
- GET        /api/dashboard/summary?month=YYYY-MM
- GET        /api/dashboard/daily-stats?month=YYYY-MM
- GET        /api/dashboard/category-stats?month=YYYY-MM
- GET        /api/dashboard/monthly-report?memberId={id}
- GET        /api/dashboard/emergency-history?memberId={id}
- GET/POST   /api/daily-plans/{date}
- GET        /api/daily-plans/board?year=YYYY&month=MM
- POST       /api/daily-plans/upload-image   (multipart file, JPG/PNG/GIF/WEBP·10MB 이하 → 이미지 URL. R2 미설정 시 /uploads/... 로컬 URL)
- GET        /api/vision-board               (미래 시각화 보드 — 로그인 회원 사진 목록, z 오름차순)
- POST       /api/vision-board               ({imageUrl, x, y, w, h, z} — 위치·크기는 보드 대비 %, imageUrl은 /uploads/ 또는 https만, 회원당 20장)
- PUT        /api/vision-board/{id}          ({x, y, w, h, z} — 보드 밖으로 안 나가게 서버에서 범위 보정)
- DELETE     /api/vision-board/{id}
- GET/POST   /api/todo-items?date=YYYY-MM-DD
- PUT/DELETE /api/todo-items/{id}                 (본인 것만 — 아니면 400 "할 일을 찾을 수 없습니다")
- GET/POST   /api/time-box?date=YYYY-MM-DD
- GET        /api/time-box-blocks?date=YYYY-MM-DD
- POST       /api/time-box-blocks
- PUT/DELETE /api/time-box-blocks/{id}            (본인 것만 — 아니면 400 "블록을 찾을 수 없습니다")
- GET        /api/running/records?memberId={id}
- GET        /api/running/records/week?start=YYYY-MM-DD
- GET        /api/running/records/year?year=YYYY
- GET/POST   /api/running/goal?memberId={id}&month=YYYY-MM
- GET        /api/habits
- POST       /api/habits
- PUT/DELETE /api/habits/{id}
- GET        /api/habits/logs?year=YYYY&month=MM
- POST       /api/habits/logs
- GET        /api/invest/quotes/market            ← 시장 지표 5개 {available, items:[{key KOSPI|NASDAQ|SP500|USDKRW|US10Y, name, value, change, changeRate, unit PT|KRW|PCT, marketOpen, tradedAt, stale}], fetchedAt} — 네이버 금융, 회원 공통 30초 캐시, 실패한 지표는 이전 값 stale=true
- GET/POST   /api/invest/setting
- PUT        /api/invest/setting/rebalance-style {style: THEME|VALUE, profitTakePct 0~100} — 테마 안 종목 고르기 (VALUE = 손해 큰 종목 우선 + 수익 실현), null = 기존 값 유지
- PUT        /api/invest/setting/rebalance-mode  {enabled} — 목표 비중 맞추기 켜기/끄기 (응답 SettingResponse, rebalanceMode·rebalanceModeChosen 포함)
- GET/POST   /api/invest/accounts
- PATCH      /api/invest/accounts/{id}/active   {active} — 계좌 켜기/끄기만 바로 저장
- GET/POST   /api/cash-accounts                 (POST·PUT·DELETE·PATCH는 ?settleMonth=YYYY-MM 필수, GET은 선택 — balance = 기준 잔액 + 그 뒤 지출·수입·월급·고정비 계산값, baseBalance·balanceAsOf·pendingCard)
  - daily-expenses·incomes body에 cashAccountId(선택, null = 기본 계좌), daily-expenses는 savingsId(선택 — 적금·청약 납입 기록) / GET /api/cash-assets?settleMonth= 는 기준 달부터 auto 계산값 (auto 달은 breakdown {SALARY·INCOME·MATURITY·FIXED·CARD·SPEND·SAVINGS: 금액} 포함)
- PUT/DELETE /api/cash-accounts/{id}
- PATCH      /api/cash-accounts/{id}/active    {active}
- GET/PUT    /api/notes/{key}                  key = budget-YYYY-MM | planner-YYYY-MM, PUT {content} (빈 값 = 삭제)
- GET        /api/invest/dashboard?yearMonth=YYYY-MM
- PUT        /api/invest/records/{id}
- POST       /api/invest/holdings/{holdingId}/trades   (체결 완료 → 보유 수량·평균단가 반영)
- GET        /api/invest/trades?yearMonth=YYYY-MM
- DELETE     /api/invest/trades/{id}                    (되돌리기 — 종목별 가장 최근 체결만)
- GET/POST   /api/invest/themes                         (투자 테마 목록 통째로 저장)
- GET/POST   /api/savings  ·  PUT/DELETE /api/savings/{id}   (적금·주택청약 — kind SAVINGS|HOUSING, 청약은 months=0·balanceOverride·region(SEOUL_BUSAN|METRO|OTHER)·householdHead, 적금은 monthlyBonus·bonusBalance 정부기여금, 응답 records = savingsId로 적은 납입 지출)
- GET/POST   /api/assets/buckets                        (자산 배분 칸 — 첫 GET에 4×25% 생성)
- GET/POST   /api/invest/diary?year=YYYY&month=M
- DELETE     /api/invest/diary/{id}
- GET/POST   /api/workouts/routines              (POST: 루틴 전체 목록을 통째로 저장)
- GET        /api/workouts/logs?year=YYYY&month=M
- POST       /api/workouts/logs                  (날짜 기준 upsert, 세트 setType: NORMAL/WARMUP/DROP/FAILURE)
- DELETE     /api/workouts/logs/{id}
- GET        /api/workouts/exercise-names?query=
- GET        /api/workouts/bookmarks             (종목명 문자열 배열)
- POST       /api/workouts/bookmarks             body {exerciseName} — 중복 저장 안 됨, 갱신된 목록 반환
- DELETE     /api/workouts/bookmarks?exerciseName=   — 갱신된 목록 반환

### 대표 홈페이지 공개 API (2026-12-16, 로그인 불필요 — GET만)
- GET        /api/public/config                  {idleMinutes, signupOpen} — 홈페이지·로그인·세션 타이머
- GET        /api/public/notices?limit=&popup=   게시된 공지 (popup=true면 앱 팝업용 최근 3개)
- GET        /api/public/notices/{id}            게시된 공지 1개 (비공개면 400)

### 관리자 API (2026-12-16, /api/admin/** = member.role ADMIN만 — 아니면 403)
- GET        /api/admin/dashboard                회원 KPI·6개월 가입·기능별 전체 기록 수·최근 가입·최근 이력·설정
- GET        /api/admin/members?q=&status=all|active|withdrawn|admin   계정 정보만 (금융 데이터 없음)
- GET/POST   /api/admin/notices                  body {category NOTICE|UPDATE|EVENT, title≤100, body≤5000, pinned, published, popup}
- PUT/DELETE /api/admin/notices/{id}
- GET        /api/admin/settings                 [{key, label, description, value, type, min, max, updatedAt}]
- PUT        /api/admin/settings/{key}           body {value, reason(필수)} — idle_minutes 5~60 / signup_open true|false, 같은 값이면 400
- GET        /api/admin/logs?limit=              변경 이력 (최대 500)
