import Link from 'next/link';
import { Seal } from '@/components/icons';
import { SITE } from '@/lib/dearhand';

export function SiteFooter() {
  return (
    <footer className="mt-2 border-t border-line2 bg-[#F7F3EC] px-5 pb-10 pt-8">
      <div className="flex items-center gap-2">
        <Seal className="h-6 w-6" />
        <span className="text-[13px] font-semibold tracking-[-0.03em]">디어핸드</span>
        <span className="font-serif text-[11px] italic text-gold">DearHand</span>
      </div>
      <p className="mt-2 text-[12.5px] leading-[1.6] text-mute">
        얼굴보다 먼저, 손끝과 글씨로 건네는 안부.
        <br />
        손등과 자필로 시작하는 직장인 블라인드 소개팅.
      </p>
      <nav className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-ink2">
        <Link href="/start" className="hover:text-wine">
          체험 시작
        </Link>
        <Link href="/privacy" className="hover:text-wine">
          개인정보 처리 방침
        </Link>
        <a href={`mailto:${SITE.email}`} className="hover:text-wine">
          {SITE.email}
        </a>
      </nav>
      <p className="mt-5 text-[11.5px] leading-[1.7] text-faint">
        지금은 체험판이에요. 이메일 인증·매칭·카드 배송은 실제로 이뤄지지 않고, 입력한 내용은 서버로 보내지 않고
        내 기기에만 남겨요.
      </p>
      <p className="mt-3 text-[11px] tracking-[0.01em] text-faint">© 2026 {SITE.englishName} · 체험판 v0.1</p>
    </footer>
  );
}
