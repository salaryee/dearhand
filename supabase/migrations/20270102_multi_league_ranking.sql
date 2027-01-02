-- =====================================================================
-- DearHand — B안 다중 리그 랭킹 (multi-league ranking) — DRAFT ONLY
-- =====================================================================
-- ⚠️ 운영 Supabase에는 실행하지 않았다. (2027-01-02 로컬 브랜치 feat/multi-league-ranking)
-- 이 파일은 승인 후 적용할 스키마 초안이다. 현재 코드는 아래 테이블 없이,
-- 기존 public.hands · public.votes 만으로 리그를 즉석 계산한다.
-- (lib/gallery/leagues.ts: 순수 함수 · 요청 시점 계산)
--
-- 적용 순서(권장): ① 인덱스(추가 전용, 무중단) → ② 선택 테이블 → ③ 배치/캐시 도입 시 스냅샷 적재
-- =====================================================================

-- ---------------------------------------------------------------------
-- ① 인덱스 — 다중 리그 집계용 (추가 전용 · 기존 쿼리 영향 없음)
-- ---------------------------------------------------------------------
-- 국가 / 국가×연령 / 연령×성별 리그의 모수 필터
create index if not exists hands_status_country_idx
  on public.hands (status, country);

create index if not exists hands_status_gender_age_idx
  on public.hands (status, gender, age_band);

-- 시선 리그(audience): 반대/같은 성별 투표자, 국가별 투표자
create index if not exists votes_voter_gender_idx
  on public.votes (voter_gender);

create index if not exists votes_voter_country_idx
  on public.votes (voter_country);

-- 어제(KST 자정 이전) 표로 직전 순위(▲/▼)를 계산할 때
create index if not exists votes_created_at_idx
  on public.votes (created_at desc);

-- ---------------------------------------------------------------------
-- ② (선택) 리그 설정 — Phase별 임계치·리그 on/off를 배포 없이 조정
--    현재는 lib/gallery/leagues.ts 상수:
--      LEAGUE_MIN_ENTRIES = 10  ·  LEAGUE_MIN_VOTES = 5
-- ---------------------------------------------------------------------
create table if not exists public.league_settings (
  league_id    text primary key,               -- 'global' | 'gender:F' | 'ag:30s:F' | 'country:KR' | 'ca:US:20s' | 'pick:JP:30s:F' …
  min_entries  integer not null default 10,    -- 리그 오픈 최소 손등(장) 수
  min_votes    integer not null default 5,     -- 공식 순위 최소 손당 표 수
  enabled      boolean not null default true,  -- Phase 1/2/3 단계 오픈 제어
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ③ (선택) 일별 리그 스냅샷 — 표가 많아지면 보드/카드를 O(1)로
--    KST 자정 배치가 하루 한 번(league_id × 손등) 적재.
--    · ▲/▼·티어 승급 = 오늘 계산값 vs 어제 스냅샷
--    · 시즌(월간) 명예의 전당 · 주간 리셋 표시
-- ---------------------------------------------------------------------
create table if not exists public.league_snapshots (
  snapshot_date date    not null,              -- Asia/Seoul 기준 날짜
  league_id     text    not null,
  hand_code     text    not null references public.hands(code) on delete cascade,
  rank          integer not null,
  top_percent   integer not null check (top_percent between 1 and 100),
  votes         integer not null,
  wins          integer not null,
  tier          text    check (tier in ('top1','top3','top10','top20','top50')),
  top_percent_at timestamptz not null default now(),
  primary key (snapshot_date, league_id, hand_code)
);

create index if not exists league_snapshots_hand_date_idx
  on public.league_snapshots (hand_code, snapshot_date desc);

create index if not exists league_snapshots_league_date_rank_idx
  on public.league_snapshots (league_id, snapshot_date desc, rank);

-- RLS: 서버 코드는 service_role 키로만 접근 (기존 테이블과 동일하게 공개 정책 없음)
alter table public.league_settings  enable row level security;
alter table public.league_snapshots enable row level security;

grant select, insert, update, delete on public.league_settings  to service_role;
grant select, insert, update, delete on public.league_snapshots to service_role;

-- ---------------------------------------------------------------------
-- 참고: 리그는 새 컬럼이 아니라 기존 컬럼으로 계산된다
--   hands:  code · country · gender · age_band · status · is_demo · created_at
--   votes:  hand_a · hand_b · chosen · voter_gender · voter_country · is_demo · created_at
--   · 연령 그룹 40s+ = age_band in ('40s','50s+')
--   · demo 0%: is_demo = false and status = 'active' 인 손등과 그 사이의 표만 집계
-- ---------------------------------------------------------------------
