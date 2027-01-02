-- DearHand — Warm Gallery (hand-back 1:1 blind battle) — Supabase / Postgres schema
-- Apply in the Supabase SQL editor (or `supabase db push`).
-- Server code uses the SERVICE ROLE key only; RLS is enabled with no public policies,
-- so the anon key cannot read or write any table directly.
--
-- SEPARATION NOTE (gallery_*): these tables belong to the warm-gallery MVP ONLY.
-- The v4.1 workplace-matching code (/match, /lounge) is preserved separately. If the same
-- Supabase project ever hosts both, keep the gallery isolated — either a dedicated `gallery`
-- schema or `gallery_`-prefixed tables (`gallery_hands`, `gallery_votes`, `gallery_reports`,
-- `gallery_sessions`, `gallery_pending_verifications`) — so the two schemas never collide.
-- The gallery's SupabaseStore expects the unprefixed names below; rename in supabase.ts too
-- if you switch to the prefixed variants.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- hands
-- ---------------------------------------------------------------------------
create table if not exists public.hands (
  code               text primary key,
  image_url          text        not null,
  country            text        not null,                        -- ISO 3166-1 alpha-2 (KR, JP, US, ...)
  gender             text        not null check (gender in ('F', 'M')),
  age_band           text        not null check (age_band in ('10s', '20s', '30s', '40s', '50s+')),
  hand_type          text        not null check (hand_type in (
                       'keyboard_office','craft_kitchen','draw_design','music_art','care_health',
                       'tools_field','sports_fitness','service_drive','home_family','study_other')),
  registered_ym      text        not null,                        -- YYYY.MM, recorded automatically
  note               text        not null default '',             -- warm one-liner (generated once)
  note_locale        text        not null default 'en' check (note_locale in ('en','ko','ja','es','zh-TW')),
  ai_report          jsonb,                                       -- result-card report. v3: {axes:{structure,texture,tone,line} 0..100, archetypeCode (computed by code from axes), note, keywords[3], locale, provider}. v2 legacy: {title, note, keywords[3], moodBars[3], locale, provider}. NULL = locale default archetype report
  is_demo            boolean     not null default false,          -- explicit demo placeholder
  status             text        not null default 'active' check (status in ('active','hidden','deleted')),
  report_count       integer     not null default 0,
  boost_until        timestamptz,                                  -- legacy boost window (kept for compatibility)
  guaranteed_boost_remaining integer not null default 0,           -- +10 on 5 daily votes, -1 per priority duel exposure
  owner_user_id      uuid,                                         -- reserved (nullable): future login-linked ownership
  verify_provider    text        not null default 'mock',         -- mock | gemini:<model> | openai:<model>
  delete_token_hash  text        not null,                        -- sha256(token); token is never stored
  created_at         timestamptz not null default now()
);

create index if not exists hands_status_gender_idx on public.hands (status, gender);
create index if not exists hands_guaranteed_boost_idx on public.hands (status, guaranteed_boost_remaining desc);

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
  id                uuid primary key default gen_random_uuid(),
  hand_code         text        not null references public.hands(code) on delete cascade,
  reporter_id       text        not null,                               -- anonymous session id
  reporter_ip_hash  text,                                               -- sha256(date|scope|salt|ip); raw IP never stored
  reason            text,
  created_at        timestamptz not null default now(),
  unique (hand_code, reporter_id)                                       -- one report per visitor per hand
);

create index if not exists reports_hand_idx on public.reports (hand_code);
create index if not exists reports_hand_ip_idx on public.reports (hand_code, reporter_ip_hash);

-- ---------------------------------------------------------------------------
-- sessions  (anonymous visitor → own hand; no login)
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  voter_id       text primary key,
  own_hand_code  text references public.hands(code) on delete set null,
  ref            text,                                            -- ?ref=<code> share-link source (1-vote unlock)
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
-- Storage: PUBLIC bucket for uploaded hand photos (matches lib/gallery/storage.ts).
--   insert into storage.buckets (id, name, public) values ('hands', 'hands', true)
--     on conflict (id) do nothing;
--   - public = true: the returned URL /storage/v1/object/public/hands/<key> is served directly
--   - key = random UUID + extension (.webp from the client capture; .jpg fallback), never guessable
--   - uploaded with `cache-control: 31536000` (1 year, immutable) and `x-upsert: true`
--   - owner DELETE removes the original object: DELETE /storage/v1/object/hands/<key>
--     (the hand row stays only as a content-free 'deleted' tombstone so /h/[code] can answer 410)
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Migration for an EXISTING project (the `create table if not exists` blocks above do not add
-- new columns). Safe to run repeatedly on a database created before the P0/P1 patch.
-- ---------------------------------------------------------------------------
alter table public.hands   add column if not exists guaranteed_boost_remaining integer not null default 0;
alter table public.hands   add column if not exists owner_user_id uuid;
-- result-card report v2 (nullable, additive — old code that only selects/in current columns is unaffected)
alter table public.hands   add column if not exists ai_report jsonb;
alter table public.reports add column if not exists reporter_ip_hash text;
alter table public.sessions add column if not exists ref text;
-- no age limit (2027-01-02): age_band gains '10s' — drop + re-add the CHECK on an existing project
-- (supabase/migrations/20270102_age_band_10s.sql holds the same statement for production)
alter table public.hands drop constraint if exists hands_age_band_check;
alter table public.hands add constraint hands_age_band_check check (age_band in ('10s', '20s', '30s', '40s', '50s+'));
create index if not exists hands_guaranteed_boost_idx on public.hands (status, guaranteed_boost_remaining desc);
create index if not exists reports_hand_ip_idx on public.reports (hand_code, reporter_ip_hash);

-- ---------------------------------------------------------------------------
-- Grants: the server uses the service_role key (RLS has no public policies).
-- Tables created through the Management API / a fresh SQL run do not always inherit
-- service_role grants, so grant them explicitly (idempotent).
-- ---------------------------------------------------------------------------
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
