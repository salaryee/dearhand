# DearHand — Warm Gallery

글로벌 손등 1:1 블라인드 대결 → 라이브 카메라 등록 → 공유 아카이브 카드 (`dearhand.com`, 동일 도메인 디렉토리 구조).
스택: Next.js 14 (App Router) · TypeScript · Tailwind CSS + 자체 스코프 CSS(`app/warm.css`, `app/v41.css`).

## 화면 (2026-12-30 웜 갤러리 MVP)

| 경로 | 내용 |
| --- | --- |
| `/` | 블라인드 1:1 대결 — 같은 성별(`F vs F` · `M vs M`) 손등 2장, 탭 즉시 국가·성별·연령대·손 유형·등록 연·월 + 따뜻한 한 줄 + 승률 공개. `0 / 10` 진행 바, 10판 완료 시 업로드 해금. 우하단 신고(서로 다른 3명 → 자동 비공개) |
| `/upload` | 라이브 카메라 촬영 전용(앨범 차단, `getUserMedia` + 손등 가이드, PC 접속 시 모바일 QR 안내) + 필수 5종(사진·국가·연령대·성별·손 유형 10칸) + `/api/hands/verify` 3중 Vision AI 검증 + 따뜻한 한 줄 1회 생성 |
| `/h/[code]` | 공유용 아카이브 결과 카드 — `Live Camera` 배지 · 등록 연·월 · 손 유형 · 따뜻한 한 줄 · `Top XX%` · `XX% Picked by Men/Women` · `XX Matches` · 국가 TOP 3 · `2x Global Visibility Boost` · 링크 복사 · 즉시 삭제(삭제 토큰) · `Save Story Card`(캔버스 export) · `Save w/ Google` 자리(준비 중) |
| `/match` | 직장인 인증 소개팅 v4.1 랜딩(기존 `feat/v4-1-mvp`의 `/` 화면을 그대로 보존 이동) |
| `/lounge` · `/privacy` | v4.1 1기 대기 라운지 · 개인정보 처리 방침(보존) |

- 다국어 5종: `en`(기본·Fallback) · `ko` · `ja` · `es` · `zh-TW`. `Accept-Language` + 우상단 작은 전환기(`dh_lang` 쿠키).
- 디자인 토큰: 배경 `#F6F4EF` · 카드 `#FFFDF9` · 텍스트 `#1C1B18` · 포인트 `#B4653E` · 테두리 `#E9E4DA`.
  타이포: `Cormorant Garamond`(워드마크·질문·따뜻한 한 줄) + `Inter`(지표·버튼·칩), 390px 모바일 퍼스트.
- `/` 메인 화면 UI 카피에는 `dating` · `소개팅` 단어를 쓰지 않는다.

## API

| 엔드포인트 | 역할 |
| --- | --- |
| `GET /api/session` | 익명 방문자 쿠키(`dh_vid`) 발급 + 투표 진행/해금 상태 |
| `GET /api/pair?exclude=` | 같은 성별 다음 대결 2장(내 손·최근 본 손 제외, 부스트 가중치 2x) |
| `POST /api/votes` | 투표 1건 기록 → 공개 정보 + 진행 갱신(오늘 5판 → 내 손 24h 부스트) |
| `POST /api/reports` | 신고 1건(방문자당 1손 1회), 서로 다른 3명 → `status='hidden'` |
| `POST /api/hands/verify` | 3중 Vision AI 검증 + 따뜻한 한 줄 1회 생성(통과 시 15분 대기 저장) |
| `POST /api/hands` | 대기 중인 검증 커밋 → `{ code, deleteToken }` (토큰은 1회만 반환, 서버엔 sha256만) |
| `DELETE /api/hands/[code]` | 삭제 토큰 검증 후 즉시 삭제 |
| `GET /api/media/[key]` | 목(mock) 스토리지에 저장된 업로드 이미지 |

## 어댑터 · 환경변수

`.env.example` 참고. **환경변수를 하나도 설정하지 않아도** 파일 기반 mock DB(`.data/mock-db.json`) + mock 스토리지 + mock Vision으로 전체 흐름이 로컬에서 돌아간다.

| 환경변수 | 기본값 | 설명 |
| --- | --- | --- |
| `DEMO_SEED` | (꺼짐) | `true`일 때만 명시적 데모 플레이스홀더(추상 SVG 12장 + 데모 투표)를 로드. UI에 `DEMO` 배지 |
| `INITIAL_VOTES_TO_UNLOCK` | `10` | 업로드 해금 투표 수 (`0`이면 게이트 없음) |
| `BOOST_DAILY_VOTES` / `BOOST_HOURS` | `5` / `24` | 2x 노출 부스트 조건 |
| `REPORTS_TO_HIDE` | `3` | 자동 비공개 신고 수 |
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
