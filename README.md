# DearHand — Hand Gallery

글로벌 손등 1:1 블라인드 대결 → 라이브 카메라 등록 → 공유 아카이브 카드 (`dearhand.com`, 동일 도메인 디렉토리 구조).
스택: Next.js 14 (App Router) · TypeScript · Tailwind CSS + 자체 스코프 CSS(`app/warm.css`, `app/v41.css`).

## 화면 (2026-12-30 UI v2 — 토스(TDS) 스타일 + 담백한 A안 문체)

토스(TDS) 라이트 테마: 배경 `#FFFFFF` · 서피스 `#F2F4F6` · 텍스트 `#191F28` · 시그니처 블루 `#3182F6`(연블루 `#E8F3FF` / `#1B64DA`) · 헤어라인 `#E5E8EB`.
타이포는 **Pretendard 단일 패밀리**(볼드 700/800, `public/fonts/PretendardVariable.woff2` 재사용)이며 세리프·장식 배지(A/B, VS, 영문 라벨)는 쓰지 않는다. `docs/mockups/`는 이전 웜 갤러리 시안 보관본이다.

| 경로 | 내용 |
| --- | --- |
| `/` | **00 홈(첫 방문 1화면)** — `downloads/dearhand-home-tds-mockup.html` 그대로: 흰 배경 390×844 스크롤 없는 TDS 홈. 헤더 `DearHand` + 우상단 언어 드롭다운, 블루 필 배지 `글로벌 손등 첫인상`, 2줄 타이틀 `손등이 주는 내 첫인상, 궁금하지 않나요?`, 서브 `3번만 고르면 전 세계 사람들의 선택을 볼 수 있어요`, 겹친 예시 손등 카드 2장(`/demo/hand-03.webp` 뒤 `예시` 배지 + `/demo/hand-04.webp` 앞 `스페인 · 30대`·`10명 중 7명` 캡슐), 한 줄 말풍선 `“차분하고 단정한 느낌의 손이에요”`, 신뢰 칩 `직접 찍은 사진만`·`지금 N개국 참여 중`, 블루 `시작하기 ›`(→ `/play`), `가입 없이 바로 3번 골라볼 수 있어요`. `/?ref=...` 진입은 `/play?ref=...`로 바로 이동. 스코프 CSS `app/home.css`(`.dhh`) |
| `/play` | **01 블라인드** — 상단 `DearHand`(Hand만 블루) · `0 / 3` 알약 · `KO ▾` + 4px 블루 진행 바, 타이틀 `호감 가는 손을 골라보세요` / 서브 `3번 고르면 내 손이 주는 인상을 알 수 있어요`, 22px 둥근 풀-블리드 사진 카드 2장(배지·VS 없음), 하단 **딱 1줄** = `지금 N개국 참여 중` 알약(탭 → 참여 현황 바텀시트) + `신고하기`. 참여 현황 시트 안에 내 성별 선택·SVG 국기 스트립·`삭제 요청: privacy@dearhand.com`을 모아 두었다(시트는 닫혀 있어도 DOM에 존재, `hidden`). **02 즉시 공개** — 연블루 `1 / 3` 알약 + 진행 바, 타이틀 `방금 고른 손의 이야기예요` / 서브 `어느 나라, 어떤 일상의 손인지 확인해 보세요`, 선택 카드 3px 블루 테두리 + `✓ 내 선택` 알약 + 하단 다크 블러 바(`국가 · 성별 · 연령대 · 2026.12` \| `10명 중 N명이 끌렸어요` 블루 알약), 비선택 카드는 톤다운 + 회색 알약(표본 부족 시 `첫인상 쌓이는 중`), `#F2F4F6` 한 줄 요약 박스(`고른 손의 한 줄 인상 · 손 유형`), 블루 56px `다음 손 보기` + `내 손 결과 카드까지 N번 남았어요`. **03 해금 모달** — 3판째 투표(공유 링크 `?ref=` 유입은 1판)에 `3 / 3` 알약 + `내 손도 올려볼까요?` + 안내 2행 + `내 손등 찍기` / `계속 둘러볼게요`. 신고는 서로 다른 3명 → 자동 비공개 |
| `/upload` | **04 라이브 카메라** — 다크 프레임 `#191F28`, 앨범 입력 차단(`getUserMedia` + 손등 SVG 윤곽 가이드 + 블루 `#3182F6` L자 크롭 브래킷 4개), `3s 타이머` + 원형 셔터. 모바일에는 QR 버튼 없음 — PC 접속(1280 등)은 별도 **모바일 QR 안내 화면**으로 분리. 인앱 브라우저(Threads/Instagram/KakaoTalk/X) UA에서만 `카메라가 안 열리면 Safari로 열기` 노출. **05 등록 폼** — `STEP 2 / 2`, 촬영 직후 3단계 상태 카드(손등 확인 / 안심·도용 검사 / 한 줄 인상)와 함께 폼 입력, 국가·성별 2택·연령대 5칸 한 줄(`10대 · 20대 · 30대 · 40대 · 50대+`)·손 유형 2열×5행 칩(선택 시 `#E8F3FF`/`#3182F6`) + 블루 `내 결과 카드 만들기`(연령 제한 없음 — 성인 확인 체크박스 없음). 폼이 다 채워지면 `/api/hands/verify` Vision 3중 검증이 백그라운드에서 자동 시작되고, 입력은 계속 가능 |
| `/h/[code]` | **06 결과 카드** — `NO. CODE · YYYY.MM` + 데모 알약 · 손 사진 · Pretendard 볼드 한 줄 인상 · `#F2F4F6` 3칸 지표(`상위 XX%` 또는 `첫인상 쌓이는 중`, 가운데 칸 **`10명 중 N명`** 굵은 한 줄 + 보조 라벨 `남성의 선택`/`여성의 선택` (`white-space: nowrap`, 어절 끊김 없음; 표본 부족 시 `첫인상 쌓이는 중`), `비교 횟수`; 표본 `N<20`·`M<10`이면 수집 중 + `n/20`·`m/10`) · `N개국 방문` 국가 알약(상위 5개 + `외 N개국`) · 부스트 카드 `5번 고르면 확정 노출 +10회` · 블루 `스토리 카드 PNG 저장`(1080×1350, Pretendard, `document.fonts.ready` 대기 + `crossOrigin="anonymous"`) · `고유 링크 복사` · `삭제 토큰으로 즉시 파기`(Storage 원본 파기 → `410 Gone`). `Save with Google`·`내 도시 알림`은 노출하지 않음 |
| `/match` | 직장인 인증 소개팅 v4.1 랜딩(기존 `feat/v4-1-mvp`의 `/` 화면을 그대로 보존 이동) |
| `/lounge` · `/privacy` | v4.1 1기 대기 라운지 · 개인정보 처리 방침(보존) |

- 글로벌 참여도 스트립: `getGlobalParticipation()`이 `status='active'` 행만 집계해 SSR로 전달. 국기는 flag-icons(MIT) 4x3 SVG를 `public/flags/4x3/`에 벤더링해 `lib/gallery/flags.ts`의 `flagSrc()`로 참조 — Windows에서 깨지는 국기 이모지는 사용하지 않는다.
- 다국어 5종: `en`(기본·Fallback) · `ko` · `ja` · `es` · `zh-TW`. `Accept-Language` + 우상단 작은 전환기(`dh_lang` 쿠키).
- 디자인 토큰(`.dhw` 스코프, `app/warm.css`): 배경 `#FFFFFF` · 서피스 `#F2F4F6` · 텍스트 `#191F28` / `#4E5968` / `#6B7684` / `#8B95A1` · 블루 `#3182F6` / `#E8F3FF` / `#1B64DA` · 헤어라인 `#E5E8EB`. 타이포는 `Pretendard` 단일 패밀리(가변폰트, `@font-face`는 `app/v41.css`), 390px 모바일 퍼스트.
- 숫자 표현: 표본이 충분하면 `winRatePct`·`pickedPct`(0~100)를 `tenOfTen()`으로 1~10 정수로 바꿔 02 공개 카드에서는 `10명 중 {n}명이 끌렸어요`(`battle.tenWord`), 06 지표 가운데 칸에서는 짧게 `10명 중 {n}명`(`result.tenShort`)로 보여준다(100% → 10명). 표본 부족(N<20 또는 M<10)이면 숫자 대신 `첫인상 쌓이는 중`.
- 데모 시드(`lib/gallery/seed.ts`): `DEMO_SEED=true`일 때만 로드. 사진은 `/public/demo/hand-01..06.webp`(600px 폭 WebP, `handrank-sample-hand` 두 장의 크롭·미러 6종 — 같은 성별 대결에서 같은 원본 사진이 겹치지 않도록 `getPair`가 다른 사진 계열을 우선 매칭)이고, 우상단 `데모` 캡슐은 얇은 화이트 캡슐(`.dhw-demotag`). `ko` 로케일에서는 `DEMO_KO_NOTES`의 한국어 한 줄 인상이 02 요약·06 제목·OG에 표시된다(`displayNote()`).
- `/` 메인 화면 UI 카피에는 `dating` · `소개팅` · `정체` · `승률` 단어를 쓰지 않는다.

## API

| 엔드포인트 | 역할 |
| --- | --- |
| `GET /api/session` | 익명 방문자 쿠키(`dh_vid`) 발급 + 투표 진행/해금 상태 |
| `GET /api/pair?exclude=` | 같은 성별 다음 대결 2장(내 손·최근 본 손 제외, 보장 매칭 남은 손 우선 배정 · 노출 1회당 −1) |
| `POST /api/votes` | 투표 1건 기록 → 공개 정보 + 진행 갱신(오늘 5판 → 내 손 24h 부스트) |
| `POST /api/reports` | 신고 1건(방문자당·IP 해시당 1손 1회), 서로 다른 3명 → `status='hidden'`, IP 해시는 sha256(날짜+솔트), 시간당 레이트 리밋 |
| `POST /api/hands/verify` | 500KB 초과 413 · IP 일 3회(429) · 전역 일 200회 서킷 브레이커(503) · 3중 Vision AI 검증 + 따뜻한 한 줄 1회 생성(통과 시 15분 대기 저장, `store:false`) · 연령 제한 없음(성인 확인 가드 없음) |
| `POST /api/hands` | 대기 중인 검증 커밋(500KB 재검증) → `{ code, deleteToken }` (토큰은 1회만 반환, 서버엔 sha256만) |
| `DELETE /api/hands/[code]` | 삭제 토큰 검증 후 Storage 원본 파일 삭제(`deleteImage`) + 신고·투표·세션 링크 정리 + 내용 없는 tombstone(`/h/[code]` → 410 Gone) |
| `GET /api/media/[key]` | 목(mock) 스토리지에 저장된 업로드 이미지 |

## 어댑터 · 환경변수

`.env.example` 참고. **환경변수를 하나도 설정하지 않아도** 파일 기반 mock DB(`.data/mock-db.json`) + mock 스토리지 + mock Vision으로 전체 흐름이 로컬에서 돌아간다.

| 환경변수 | 기본값 | 설명 |
| --- | --- | --- |
| `DEMO_SEED` | (꺼짐) | `true`일 때만 명시적 데모 플레이스홀더(실사풍 손등 사진 6종 WebP 크롭 + 데모 투표 12손)를 로드. UI에 연한 `데모` 캡슐 |
| `INITIAL_VOTES_TO_UNLOCK` / `REF_UNLOCK_VOTES` | `3` / `1` | 업로드 해금 투표 수 (`?ref=` 공유 링크 유입은 1판) |
| `BOOST_DAILY_VOTES` / `BOOST_GUARANTEE_MATCHES` | `5` / `10` | 하루 5판 투표 시 추가 매칭 +10회 보장(대결 노출마다 −1) |
| `REPORTS_TO_HIDE` / `REPORT_RATE_LIMIT_PER_HOUR` | `3` / `10` | 자동 비공개 신고 수 / IP 해시당 시간당 신고 한도
| `MIN_MATCHES_FOR_RANK` / `MIN_OPP_VOTES_FOR_PICK` | `20` / `10` | `상위 XX%` · `10명 중 n명이 끌렸어요` 최소 표본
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
```

## 구조

```
app/page.tsx                 /  (first-visit home, `/?ref=` → /play?ref=)
app/play/page.tsx            /play  (blind duel)
app/upload/page.tsx          /upload
app/h/[code]/page.tsx        /h/[code]
app/match/page.tsx           v4.1 직장인 소개팅 랜딩(보존)
app/api/...                  session · pair · votes · reports · hands · media
components/gallery/...       BattleExperience · UploadExperience · ResultActions · BoostCard · LanguageSwitcher
lib/gallery/                 types · config · i18n(5개 언어) · service · stats · seed · vision · storage · db/(mock·supabase·schema.sql)
app/warm.css                 TDS(토스) 디자인 시스템(.dhw 스코프, Pretendard)
public/fonts/PretendardVariable.woff2   Pretendard 가변폰트(v41.css @font-face)
public/demo/hand-01..06.webp DEMO 손등 사진 6종 (600px WebP, 샘플 2장의 크롭·미러)
```
