# 디어핸드 DearHand

**얼굴보다 먼저, 손끝과 글씨로 건네는 안부.**
명함 이메일로 직장만 인증하고, 손등 사진과 자필 답변으로 먼저 마음을 건네는 블라인드 소개팅 — 2026 크리스마스 시즌 웹앱입니다.

- 라이브: <https://dearhand.com>
- 스택: Next.js 14 (App Router) · TypeScript · Tailwind CSS
- 환경변수 없음. 서버 저장 없음(체험판은 브라우저 로컬 저장소만 사용).

## 화면

| 경로 | 내용 |
| --- | --- |
| `/` | 홈 — 크리스마스 시즌 스토리, 세 가지 약속, 진행 순서, FAQ |
| `/start` | 3단계 프로필 등록 체험 — 회사 도메인 판별 · 손등/자필 등록 · MBTI·생활 리듬 |
| `/match` | 오늘의 추천 — AI 매칭 이유 3줄, 신청 확인 시트 |
| `/chat` | 대화 & 단계적 공개 — 10번째 대화 + 서로 동의 시 사진 공개, 연락처 요구 차단 |
| `/privacy` | 개인정보 처리 방침(체험판) — 로컬 기록 삭제 버튼 |

## SEO

- `metadataBase: https://dearhand.com`, Open Graph / Twitter 카드
- 동적 OG 이미지 `/api/og` (1200×630, Noto Sans KR + 손글씨 폰트 서브셋)
- `sitemap.xml`, `robots.txt` (`/chat`, `/api/` 크롤링 제외)

## 개발

```bash
npm install
npm run dev
npx tsc --noEmit   # 타입 검사
npm run build      # 프로덕션 빌드
```

## 디자인

390px 모바일 퍼스트. 아이보리 `#FAF8F5` · 로즈우드 `#6B2C3F` · 골드 `#A9805A` · 라인 `#EAE3D9`.
손등 사진과 자필 답변 이미지는 AI 생성 목업이며, 인물·회사·이메일은 모두 예시값입니다.
