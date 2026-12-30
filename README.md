# DearHand — Warm Gallery

글로벌 손등 1:1 블라인드 대결 → 라이브 카메라 등록 → 공유 아카이브 카드 (`dearhand.com`, 동일 도메인 디렉토리 구조).
스택: Next.js 14 (App Router) · TypeScript · Tailwind CSS + 자체 스코프 CSS(`app/warm.css`, `app/v41.css`).

## 화면 (2026-12-30 웜 갤러리 MVP)

| 경로 | 내용 |
| --- | --- |
| `/` | 블라인드 1:1 대결 — 같은 성별(`F vs F` · `M vs M`) 손등 2장, 탭 즉시 국가·성별·연령대·손 유형·등록 연·월 + 따뜻한 한 줄 + 승률 공개. `0 / 3` 진행 바, 3판 완료 시 업로드 해금(공유 링크 `?ref=` 유입은 1판). 탭 반전 모션·VS 호흡·Next Match 카드 인 모션. 하단에 실제 활성 손등 기준 글로벌 참여도 스트립(상위 3개국 + `+N`, **활성 국가 3개 이상일 때만** 노출, 이모지 국기 금지 → `public/flags/4x3` SVG). 우하단 신고(서로 다른 3명 → 자동 비공개, IP 해시 중복 방지 + 시간당 레이트 리밋) |
| `/upload` | 라이브 카메라 촬영 전용(앨범 차단, `getUserMedia` + 손등 가이드, PC 접속 시 모바일 QR 안내) + 필수 5종(사진·국가·연령대·성별·손 유형 10칸) + `/api/hands/verify` 3중 Vision AI 검증 + 따뜻한 한 줄 1회 생성 |
| `/h/[code]` | 공유용 아카이브 결과 카드 — `Live Camera` 배지 · 등록 연·월 · 손 유형 · 따뜻한 한 줄 · 수치 카운트업(0.5초) · `Top XX%`(총 대결 20 이상일 때만, 미만은 `Collecting samples (N/20)`) · `XX% Picked by Men/Women`(이성 투표 10 이상일 때만, 미만은 `Collecting (M/10)`) · `XX Matches` · 국가 TOP 3 · `오늘 5판 투표 = 추가 매칭 +10회 보장`(대결 노출 시 우선 배정 후 1씩 차감) · 링크 복사(`?ref=` 포함) · 즉시 삭제(삭제 토큰 → Storage 원본 파일 파기 + 레코드 정리, 삭제 코드는 `410 Gone`) · `Save Story Card`(캔버스 export) · 북마크 안내(Google Auth 자리는 주석으로만 유지) |
| `/match` | 직장인 인증 소개팅 v4.1 랜딩(기존 `feat/v4-1-mvp`의 `/` 화면을 그대로 보존 이동) |
| `/lounge` · `/privacy` | v4.1 1기 대기 라운지 · 개인정보 처리 방침(보존) |

- 글로벌 참여도 스트립: `getGlobalParticipation()`이 `status='active'` 행만 집계해 SSR로 전달. 국기는 flag-icons(MIT) 4x3 SVG를 `public/flags/4x3/`에 벤더링해 `lib/gallery/flags.ts`의 `flagSrc()`로 참조 — Windows에서 깨지는 국기 이모지는 사용하지 않는다.
- 다국어 5종: `en`(기본·Fallback) · `ko` · `ja` · `es` · `zh-TW`. `Accept-Language` + 우상단 작은 전환기(`dh_lang` 쿠키).
- 디자인 토큰: 배경 `#F6F4EF` · 카드 `#FFFDF9` · 텍스트 `#1C1B18` · 포인트 `#B4653E` · 테두리 `#E9E4DA`.
  타이포: `Cormorant Garamond`(워드마크·질문·따뜻한 한 줄) + `Inter`(지표·버튼·칩), 390px 모바일 퍼스트.
- `/` 메인 화면 UI 카피에는 `dating` · `소개팅` 단어를 쓰지 않는다.

## API

| 엔드포인트 | 역할 |
| --- | --- |
| `GET /api/session` | 익명 방문자 쿠키(`dh_vid`) 발급 + 투표 진행/해금 상태 |
| `GET /api/pair?exclude=` | 같은 성별 다음 대결 2장(내 손·최근 본 손 제외, 보장 매칭 남은 손 우선 배정 · 노출 1회당 −1) |
| `POST /api/votes` | 투표 1건 기록 → 공개 정보 + 진행 갱신(오늘 5판 → 내 손 24h 부스트) |
| `POST /api/reports` | 신고 1건(방문자당·IP 해시당 1손 1회), 서로 다른 3명 → `status='hidden'`, IP 해시는 sha256(날짜+솔트), 시간당 레이트 리밋 |
| `POST /api/hands/verify` | 18+ 확인(`adultConfirmed`) · 500KB 초과 413 · IP 일 3회(429) · 전역 일 200회 서킷 브레이커(503) · 3중 Vision AI 검증 + 따뜻한 한 줄 1회 생성(통과 시 15분 대기 저장, `store:false`) |
| `POST /api/hands` | 대기 중인 검증 커밋(500KB 재검증) → `{ code, deleteToken }` (토큰은 1회만 반환, 서버엔 sha256만) |
| `DELETE /api/hands/[code]` | 삭제 토큰 검증 후 Storage 원본 파일 삭제(`deleteImage`) + 신고·투표·세션 링크 정리 + 내용 없는 tombstone(`/h/[code]` → 410 Gone) |
| `GET /api/media/[key]` | 목(mock) 스토리지에 저장된 업로드 이미지 |

## 어댑터 · 환경변수

`.env.example` 참고. **환경변수를 하나도 설정하지 않아도** 파일 기반 mock DB(`.data/mock-db.json`) + mock 스토리지 + mock Vision으로 전체 흐름이 로컬에서 돌아간다.

| 환경변수 | 기본값 | 설명 |
| --- | --- | --- |
| `DEMO_SEED` | (꺼짐) | `true`일 때만 명시적 데모 플레이스홀더(추상 SVG 12장 + 데모 투표)를 로드. UI에 `DEMO` 배지 |
| `INITIAL_VOTES_TO_UNLOCK` / `REF_UNLOCK_VOTES` | `3` / `1` | 업로드 해금 투표 수 (`?ref=` 공유 링크 유입은 1판) |
| `BOOST_DAILY_VOTES` / `BOOST_GUARANTEE_MATCHES` | `5` / `10` | 하루 5판 투표 시 추가 매칭 +10회 보장(대결 노출마다 −1) |
| `REPORTS_TO_HIDE` / `REPORT_RATE_LIMIT_PER_HOUR` | `3` / `10` | 자동 비공개 신고 수 / IP 해시당 시간당 신고 한도
| `MIN_MATCHES_FOR_RANK` / `MIN_OPP_VOTES_FOR_PICK` | `20` / `10` | `Top XX%` · `Picked by XX%` 최소 표본
| `MAX_IMAGE_BYTES` | `512000` | base64 디코딩 후 업로드 상한(500 KB, 초과 시 413)
| `VISION_DAILY_IP_LIMIT` / `VISION_DAILY_GLOBAL_LIMIT` | `3` / `200` | Vision 검증 IP 일일 한도(429) / 전역 일일 서킷 브레이커(503)
| `IP_HASH_SALT` | (기본값) | 신고·Vision IP 해시에 섞는 솔트(운영 필수 설정) |
| `VISION_API_KEY` (+ `VISION_MODEL`, `VISION_API_BASE`) | (없음 → mock) | OpenAI 호환 Vision 채팅 호출 |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (+ `SUPABASE_STORAGE_BUCKET`) | (없음 → mock) | 둘 다 있으면 Postgres(PostgREST) + Storage 어댑터로 전환. 스키마 `lib/gallery/db/schema.sql` |

## 개발

```bash
npm install
DEMO_SEED=true npm run dev   # http://localhost:3000
npx tsc --noEmit             # 타입 검사
npm run build                # 프로덕션 빌드
node scripts/generate-demo-hands.mjs   # 데모 SVG 재생성
```

## 구조

```
app/page.tsx                 /  (blind duel)
app/upload/page.tsx          /upload
app/h/[code]/page.tsx        /h/[code]
app/match/page.tsx           v4.1 직장인 소개팅 랜딩(보존)
app/api/...                  session · pair · votes · reports · hands · media
components/gallery/...       BattleExperience · UploadExperience · ResultActions · BoostCard · LanguageSwitcher
lib/gallery/                 types · config · i18n(5개 언어) · service · stats · seed · vision · storage · db/(mock·supabase·schema.sql)
app/warm.css                 웜 갤러리 디자인 시스템(.dhw 스코프)
public/fonts/gallery/        Cormorant Garamond · Inter (latin woff2)
public/demo/hands/           DEMO 플레이스홀더 SVG 12장
```
