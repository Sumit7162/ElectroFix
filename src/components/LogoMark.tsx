/** The ElectroFix mark: an E whose middle bar is a spanner. Same art as app/icon.svg. */
export default function LogoMark({ className, id }: { className?: string; id: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#db2777" />
          <stop offset="1" stopColor="#f0820f" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${id})`} />
      <path fill="#fff" d="M17 11h31.5a3.750 3.750 0 0 1 0 7.500H22v9.500h13.2a9 9 0 0 1 15.300-2.200L44 29v6l6.500 3.200A9 9 0 0 1 35.200 36H22v9.500h26.5a3.750 3.750 0 0 1 0 7.500H17a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4z" />
    </svg>
  )
}
