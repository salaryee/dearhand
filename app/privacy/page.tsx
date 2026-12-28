import type { Metadata } from 'next';
import Link from 'next/link';
import { V41Icon } from '@/components/v41/icons';
import { SITE } from '@/lib/dearhand';

export const metadata: Metadata = {
  title: '개인정보 처리 방침',
  description:
    '디어핸드가 받지 않는 정보(얼굴 · 실명 · 전화번호 · 명함)와, 가입 시 올린 사진을 비공개 Storage에 보관하고 탈퇴 즉시 파기하는 기준을 안내합니다.',
  alternates: { canonical: '/privacy' },
  robots: { index: true, follow: true },
};

const sections: { title: string; body: string[]; list?: string[] }[] = [
  {
    title: '1. 가입할 때 받는 정보',
    body: [],
    list: [
      '성별 · 출생연도 · 큰 권역(시·도) — 1초 선택. 직무 · 세부 주소 · 명함은 받지 않아요.',
      '손등 사진 1장, 손글씨 답변 사진 1장.',
      '회사 이메일 — 6자리 인증번호를 한 번 보내 재직만 확인하고, 이메일 원문 대신 해시값으로 보관해요. 회사 도메인은 같은 회사 사람을 추천에서 숨기는 데에만 써요.',
      '(선택) 익명 손글씨 한 줄 공개 동의 — 기본은 꺼져 있어요.',
    ],
  },
  {
    title: '2. 받지 않는 정보',
    body: ['얼굴 사진, 실명, 전화번호, 명함 이미지는 수집하지 않아요.'],
    list: [
      '회사명 · 직무 · 세부 주소는 다른 참여자에게 표시하지 않아요.',
      '얼굴은 끝까지 비공개예요.',
    ],
  },
  {
    title: '3. 사진 보관과 파기',
    body: [],
    list: [
      '올린 사진은 위치(GPS) · 기기 정보(EXIF)를 제거한 뒤 비공개 Storage에 저장해요. 공개 주소로 열리지 않고, 매칭된 상대에게만 단계적으로 보여요.',
      '회원 탈퇴 시 프로필과 사진을 즉시 파기해요.',
      '화면 무단 캡처 · 저장을 금지해요.',
    ],
  },
  {
    title: '4. 이용 목적',
    body: [
      '1기 매칭, 같은 회사 동료 제외, 매칭 알림에만 이용해요. 광고 · 판매 · 제3자 제공을 하지 않아요.',
    ],
  },
  {
    title: '5. 국외 이전',
    body: [
      '서비스 운영을 위해 Vercel(호스팅), Supabase(데이터베이스 · 비공개 Storage), Resend(이메일 발송)에 정보가 저장 · 전송돼요. 국내 법령이 요구하는 보호 조치를 따르며, 다른 목적으로 이전하지 않아요.',
    ],
  },
  {
    title: '6. 보관 기간과 탈퇴',
    body: [
      '재직 인증은 6개월 동안 유효하고, 만료되면 다시 확인해요. 탈퇴는 언제든 할 수 있고, 탈퇴 즉시 파기해요.',
    ],
  },
  {
    title: '7. 미혼 직장인 확인',
    body: [
      '미혼 직장인 본인만 참여할 수 있어요. 허위 정보가 확인되면 이용이 제한될 수 있어요.',
    ],
  },
  {
    title: '8. 문의',
    body: [`궁금한 점은 ${SITE.email}로 보내주세요. 확인하는 대로 답장드릴게요.`],
  },
];

const SUMMARY = [
  { icon: 'eyeOff', label: '얼굴 · 실명 · 전화 · 명함 미수집' },
  { icon: 'lock', label: '사진 비공개 Storage 보관' },
  { icon: 'shieldCheck', label: '탈퇴 즉시 파기' },
  { icon: 'mail', label: '회사 메일은 인증에만' },
] as const;

export default function PrivacyPage() {
  return (
    <div className="dh41 privacy">
      <header className="pv-top">
        <Link href="/" className="ln-back" aria-label="메인으로">
          <V41Icon name="chevronLeft" size={22} />
        </Link>
        <span className="ln-title">개인정보 처리 방침</span>
      </header>

      <main className="pv-main">
        <p className="pv-eyebrow">Privacy</p>
        <h1 className="pv-h1">
          얼굴 · 실명 · 전화번호는
          <br />
          받지 않아요.
        </h1>
        <p className="pv-sub">
          디어핸드는 손등과 손글씨처럼 조심스러운 것만 다뤄요. 가입할 때 올린 사진은 비공개로 보관하고,
          탈퇴하면 바로 파기해요.
        </p>
        <p className="pv-date">시행일 2026년 12월 28일 · v4.1</p>

        <ul className="pv-summary">
          {SUMMARY.map((item) => (
            <li key={item.label}>
              <V41Icon name={item.icon} size={15} />
              {item.label}
            </li>
          ))}
        </ul>

        {sections.map((s) => (
          <section key={s.title} className="pv-sec">
            <h2>{s.title}</h2>
            {s.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {s.list && (
              <ul>
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>

      <footer className="pv-foot">
        <Link href="/">메인으로</Link>
        <span aria-hidden="true">·</span>
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
        <span aria-hidden="true">·</span>
        <span>© 2026 DearHand</span>
      </footer>
    </div>
  );
}
