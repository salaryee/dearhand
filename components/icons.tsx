type IconProps = { className?: string; strokeWidth?: number };

export function Seal({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="19" fill="#6B2C3F" />
      <circle
        cx="20"
        cy="20"
        r="15.2"
        fill="none"
        stroke="rgba(255,255,255,0.34)"
        strokeWidth="1"
        strokeDasharray="1.6 2.6"
      />
      <text
        x="20"
        y="26.4"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="16"
        fontStyle="italic"
        fill="#FBF6F5"
      >
        D
      </text>
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <Seal className={compact ? 'h-6 w-6' : 'h-[30px] w-[30px]'} />
      <span className="flex items-baseline gap-1.5">
        <span className="text-[15.5px] font-semibold tracking-[-0.03em]">디어핸드</span>
        <span className="font-serif text-[11.5px] italic tracking-[0.03em] text-gold">DearHand</span>
      </span>
    </span>
  );
}

export function Check({ className = 'h-4 w-4', strokeWidth = 2.2 }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 10.6l3.3 3.4 7.7-8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckCircle({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
      <path
        d="M6.4 10.2l2.4 2.4 4.7-4.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Lock({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="4.2" y="8.6" width="11.6" height="8" rx="2.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.2 8.6V6.7a2.8 2.8 0 015.6 0v1.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Mail({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2.4" y="4.6" width="15.2" height="10.8" rx="2.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.2 6.4l6.2 4.6a1 1 0 001.2 0l6.2-4.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Hand({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.4 9.2V5.3a1.2 1.2 0 012.4 0v3.4M8.8 8.6V4.4a1.2 1.2 0 012.4 0v4.2M11.2 8.8V5.4a1.2 1.2 0 012.4 0v4.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M13.6 9.2V7.6a1.2 1.2 0 012.4 0v4.6c0 2.9-2.2 5.2-5 5.2h-1.1c-1.6 0-3-.8-3.8-2.1L3.9 12c-.5-.8-.2-1.8.6-2.2.7-.4 1.5-.1 1.9.5l.9 1.3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Pen({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.2 16.8l1-3.4 8.6-8.6a1.6 1.6 0 012.3 0l1.1 1.1a1.6 1.6 0 010 2.3l-8.6 8.6-3.4 1z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M11.4 6.2l2.4 2.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Sparkle({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 2.6l1.55 4.4 4.4 1.55-4.4 1.55L10 14.5l-1.55-4.4L4.05 8.55l4.4-1.55L10 2.6z"
        fill="currentColor"
      />
      <path d="M15.6 13.2l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6.6-1.7z" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

export function Arrow({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M4 10h11.5M11.2 5.4L16 10l-4.8 4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronLeft({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M12.5 4.5L7 10l5.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Plus({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Camera({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M3 7.6A1.6 1.6 0 014.6 6h1.5l1-1.6h4.8L13 6h2.4A1.6 1.6 0 0117 7.6v7A1.6 1.6 0 0115.4 16H4.6A1.6 1.6 0 013 14.4v-6.8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="10" cy="10.8" r="2.7" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function Send({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M10 15.5V5M6.2 8.6L10 4.8l3.8 3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
