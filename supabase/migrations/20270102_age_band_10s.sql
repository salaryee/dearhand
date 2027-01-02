-- =====================================================================
-- DearHand — 연령대 '10s' 추가 (나이 제한 없음 · 2027-01-02)
-- =====================================================================
-- 필님 지시: "난 손등 사진 촬영에 나이 제한을 두지 않을거야. 그래서 연령대에도 10대를 넣어주고"
-- 운영 public.hands.age_band CHECK 제약(hands_age_band_check)이 '10s'를 막고 있어
-- (실DB 탐침 2027-01-02: age_band='10s' → PostgreSQL 23514 hands_age_band_check 위반 확인)
-- 아래 두 문장을 운영 Supabase에 1회 실행해야 10대 손등 등록이 저장된다.
-- 적용: Supabase Management API  POST /v1/projects/<ref>/database/query  (임시 PAT 필요, 끝나면 폐기)
-- =====================================================================
alter table public.hands drop constraint if exists hands_age_band_check;
alter table public.hands add constraint hands_age_band_check
  check (age_band in ('10s', '20s', '30s', '40s', '50s+'));
