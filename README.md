# DearHand — Warm Gallery

글로벌 손등 1:1 블라인드 대결 → 라이브 카메라 등록 → 공유 아카이브 카드 (`dearhand.com`, 동일 도메인 디렉토리 구조).
스택: Next.js 14 (App Router) · TypeScript · Tailwind CSS + 자체 스코프 CSS(`app/warm.css`, `app/v41.css`).

## 화면 (2026-12-30 웜 갤러리 MVP · UI v1 Kinfolk 웜 갤러리)

디자인 원본 시안 7장은 `docs/mockups/`(`01_blind_match` ~ `07_return_home`), 1차 구현 범위는 `01`~`06` 화면이다.

| 경로 | 내용 |
| --- | --- |
| `/` | **01 블라인드 대결** — `BLIND MATCH · NO LOGIN` + 세리프 헤드라인, A/B 세로 카드(코너 `A`/`B` 배지, 테라코타 아웃라인 `VS`), 우상단 해금 알약(`0 / 3`~`3 / 3`). **02 즉시 공개** — 선택 카드 테라코타 테두리 + `A · 선택됨` + 하단 크림 바(국가·성별·연령대·등록 연·월 + 승률/`표본 수집 중`), `HAND A · 따뜻한 한 줄` 인용 카드 + 손 유형 칩, 다크 알약 CTA `다음 대결 보기 →`. **03 해금 모달** — 3판째 투표(공유 링크 `?ref=` 유입은 1판)에 `UNLOCKED` + 원형 SVG 진행 링(`3 / 3`) + 안내 2행 + `내 손등 촬영하기` / `계속 대결만 볼게요`. 하단에 내 성별 선택·글로벌 참여도 스트립(활성 3개국 이상일 때만, `public/flags/4x3` SVG)·신고(서로 다른 3명 → 자동 비공개) |
| `/upload` | **04 라이브 카메라** — 다크 프레임, 앨범 입력 차단(`getUserMedia` + 손등 SVG 윤곽 가이드 + 테라코타 L 크롭 브라켓 4개), `3s 타이머` + 원형 셔터. 모바일에는 QR 버튼 없음 — PC 접속(1280 등)은 별도 **모바일 QR 안내 화면**으로 분리. 인앱 브라우저(Threads/Instagram/KakaoTalk/X) UA에서만 `카메라가 안 열리면 Safari로 열기` 노출. **05 등록 폼** — 촬영 직후 3단계 상태 카드(손등 확인 / 안심·도용 검사 / 한 줄 인상)와 함께 폼 입력, 국가·성별 2택·연령대·손 유형 2열×5행 테라코타 칩 + 필수 연령 확인 체크(`만 19세 이상`) + `내 결과 카드 만들기`. 폼이 다 채워지면 `/api/hands/verify` Vision 3중 검증이 백그라운드에서 자동 시작되고(성인 확인 가드는 서버에 유지), 입력은 계속 가능 |
| `/h/[code]` | **06 아카이브 카드** — `DEARHAND ARCHIVE` · `NO. CODE · YYYY.MM` · 손 사진 · 세리프 제목(첫인상 한 줄) · 3열 지표(`상위 XX%`/`XX%`/대결, 표본 부족 시 `초기 표본 수집 중` + `n/20`·`m/10`) · `N개국 방문` 국가 알약(상위 5개 + `외 N개국`) · `오늘 5판 투표 = 확정 노출 +10회 보장`(유지) · `스토리 카드 PNG 저장`(1080×1350, `document.fonts.ready` 대기 + `crossOrigin="anonymous"`) · `고유 링크 복사` · `삭제 토큰으로 즉시 파기`(Storage 원본 파기 → `410 Gone`). `Save with Google`·`내 도시 알림`은 노출하지 않음 |
| `/match` | 직장인 인증 소개팅 v4.1 랜딩(기존 `feat/v4-1-mvp`의 `/` 화면을 그대로 보존 이동) |
| `/lounge` · `/privacy` | v4.1 1기 대기 라운지 · 개인정보 처리 방침(보존) |

- 글로벌 참여도 스트립: `getGlobalParticipation()`이 `status='active'` 행만 집계해 SSR로 전달. 국기는 flag-icons(MIT) 4x3 SVG를 `public/flags/4x3/`에 벤더링해 `lib/gallery/flags.ts`의 `flagSrc()`로 참조 — Windows에서 깨지는 국기 이모지는 사용하지 않는다.
- 다국어 5종: `en`(기본·Fallback) · `ko` · `ja` · `es` · `zh-TW`. `Accept-Language` + 우상단 작은 전환기(`dh_lang` 쿠키).
- 디자인 토큰: 배경 `#F6F4EF` · 카드 `#FFFDF9` · 텍스트 `#1C1B18` · 포인트 `#B4653E` · 1px 헤어라인 `#E6E0D6`.
  타이포: `Cormorant Garamond`(영문 세리프) + `Noto Serif KR`(한글 세리프, `public/fonts/gallery/noto-serif-kr.woff2` — EUC-KR 2,350음절 서브셋, OFL) + `Inter`(라틴 산세리프) + `Pretendard`(한글 산세리프), 390px 모바일 퍼스트.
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
