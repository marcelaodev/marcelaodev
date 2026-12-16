export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="16" width="14" height="14" rx="3.6" fill="#2F9BFF" />
      <path
        d="M10.6 19.2 6.1 23l4.5 3.8"
        stroke="#08090B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="16" y="2" width="14" height="14" rx="3.6" fill="#FF6B1A" />
      <path
        d="M21.4 5.2 25.9 9l-4.5 3.8"
        stroke="#08090B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      marcelão<span className="wordmark-dot">.dev</span>
    </span>
  );
}
