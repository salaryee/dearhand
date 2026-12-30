-- DearHand — Warm Gallery (hand-back 1:1 blind battle) — Supabase / Postgres schema
-- Apply in the Supabase SQL editor (or `supabase db push`).
-- Server code uses the SERVICE ROLE key only; RLS is enabled with no public policies,
-- so the anon key cannot read or write any table directly.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- hands
-- ---------------------------------------------------------------------------
create table if not exists public.hands (
  code               text primary key,
  image_url          text        not null,
  country            text        not null,                        -- ISO 3166-1 alpha-2 (KR, JP, US, ...)
  gender             text        not null check (gender in ('F', 'M')),
  age_band           text        not null check (age_band in ('20s', '30s', '40s', '50s+')),
  hand_type          text        not null check (hand_type in (
                       'keyboard_office','craft_kitchen','draw_design','music_art','care_health',
                       'tools_field','sports_fitness','service_drive','home_family','study_other')),
  registered_ym      text        not null,                        -- YYYY.MM, recorded automatically
  note               text        not null default '',             -- warm one-liner (generated once)
  note_locale        text        not null default 'en' check (note_locale in ('en','ko','ja','es','zh-TW')),
  is_demo            boolean     not null default false,          -- explicit demo placeholder
  status             text        not null default 'active' check (status in ('active','hidden','deleted')),
  report_count       integer     not null default 0,
  boost_until        timestamptz,                                  -- 2x visibility boost while > now()
  verify_provider    text        not null default 'mock',         -- mock | openai:<model> | ...
  delete_token_hash  text        not null,                        -- sha256(token); token is never stored
  created_at         timestamptz not null default now()
);

create index if not exists hands_status_gender_idx on public.hands (status, gender);

-- ---------------------------------------------------------------------------
-- votes  (same-gender pairs only: F vs F / M vs M — enforced by the API)
-- ---------------------------------------------------------------------------
create table if not exists public.votes (
  id             uuid primary key default gen_random_uuid(),
  hand_a         text        not null references public.hands(code) on delete cascade,
  hand_b         text        not null references public.hands(code) on delete cascade,
  chosen         text        not null references public.hands(code),
  voter_id       text,                                             -- anonymous session id (cookie)
  voter_gender   text        check (voter_gender in ('F', 'M')),   -- optional "voting as" toggle
  voter_country  text,                                             -- best-effort (edge header / locale)
  is_demo        boolean     not null default false,
  created_at     timestamptz not null default now()
);

create index if not exists votes_hand_a_idx on public.votes (hand_a);
create index if not exists votes_hand_b_idx on public.votes (hand_b);
create index if not exists votes_voter_created_idx on public.votes (voter_id, created_at desc);

-- ---------------------------------------------------------------------------
-- reports  (3 distinct reporters auto-hides the hand — see REPORTS_TO_HIDE)
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id           uuid primary key default gen_random_uuid(),
  hand_code    text        not null references public.hands(code) on delete cascade,
  reporter_id  text        not null,                               -- anonymous session id
  reason       text,
  created_at   timestamptz not null default now(),
  unique (hand_code, reporter_id)                                  -- one report per visitor per hand
);

create index if not exists reports_hand_idx on public.reports (hand_code);

-- ---------------------------------------------------------------------------
-- sessions  (anonymous visitor → own hand; no login)
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  voter_id       text primary key,
  own_hand_code  text references public.hands(code) on delete set null,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- pending_verifications  (result of /api/hands/verify, consumed by POST /api/hands)
-- ---------------------------------------------------------------------------
create table if not exists public.pending_verifications (
  id          text primary key,
  payload     jsonb       not null,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- RLS: server-only access (service role bypasses RLS). No public policies on purpose.
-- ---------------------------------------------------------------------------
alter table public.hands                enable row level security;
alter table public.votes                enable row level security;
alter table public.reports              enable row level security;
alter table public.sessions             enable row level security;
alter table public.pending_verifications enable row level security;

-- ---------------------------------------------------------------------------
-- Storage: private bucket for uploaded hand photos.
--   create bucket `hands` (public read = false). The app serves /api/media/<key>
--   or public URLs depending on the storage adapter.
-- ---------------------------------------------------------------------------
-- insert into storage.buckets (id, name, public) values ('hands', 'hands', true)
--   on conflict (id) do nothing;
