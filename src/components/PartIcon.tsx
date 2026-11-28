/** Line drawings of the replacement part itself, so the customer can see
 *  what is physically going into their device. */
export default function PartIcon({
  kind, className = 'h-16 w-16',
}: { kind: string; className?: string }) {
  const common = {
    className,
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }

  switch (kind) {
    case 'screen':
      return (
        <svg {...common}>
          <rect x="16" y="6" width="32" height="52" rx="4" />
          <rect x="20" y="12" width="24" height="38" rx="1" />
          <path d="M26 18 32 30 27 40 35 50" />
          <path d="M32 30 42 36M32 30 22 35" />
        </svg>
      )
    case 'battery':
      return (
        <svg {...common}>
          <rect x="14" y="12" width="36" height="42" rx="4" />
          <path d="M26 8h12v4H26z" />
          <path d="M34 22l-7 12h10l-7 12" />
        </svg>
      )
    case 'port':
      return (
        <svg {...common}>
          <rect x="10" y="26" width="44" height="14" rx="7" />
          <path d="M20 33h24" />
          <path d="M32 40v12M26 52h12" />
        </svg>
      )
    case 'camera':
      return (
        <svg {...common}>
          <rect x="10" y="16" width="44" height="34" rx="6" />
          <circle cx="32" cy="33" r="10" />
          <circle cx="32" cy="33" r="4" />
          <path d="M22 16l4-6h12l4 6" />
        </svg>
      )
    case 'speaker':
      return (
        <svg {...common}>
          <path d="M14 26h8l10-9v30l-10-9h-8z" />
          <path d="M40 24a12 12 0 010 16M46 19a19 19 0 010 26" />
        </svg>
      )
    case 'fingerprint':
      return (
        <svg {...common}>
          <path d="M20 40a14 14 0 0124-10" />
          <path d="M24 46a10 10 0 0116-12" />
          <path d="M29 50a6 6 0 019-8" />
          <circle cx="32" cy="32" r="22" strokeDasharray="4 5" />
        </svg>
      )
    case 'button':
      return (
        <svg {...common}>
          <rect x="24" y="10" width="16" height="12" rx="4" />
          <rect x="24" y="30" width="16" height="24" rx="6" />
        </svg>
      )
    case 'board':
      return (
        <svg {...common}>
          <rect x="10" y="12" width="44" height="40" rx="4" />
          <rect x="20" y="22" width="14" height="12" rx="2" />
          <path d="M40 22h6M40 28h6M40 34h6M20 42h26" />
          <circle cx="16" cy="18" r="1.5" /><circle cx="16" cy="46" r="1.5" />
        </svg>
      )
    case 'keyboard':
      return (
        <svg {...common}>
          <rect x="6" y="18" width="52" height="30" rx="4" />
          <path d="M14 27h4M24 27h4M34 27h4M44 27h4M14 35h4M24 35h4M34 35h4M44 35h4M20 42h24" />
        </svg>
      )
    case 'storage':
      return (
        <svg {...common}>
          <rect x="8" y="22" width="48" height="20" rx="3" />
          <path d="M16 42v6M24 42v6M32 42v6M40 42v6M48 42v6" />
          <path d="M18 30h12" />
        </svg>
      )
    case 'memory':
      return (
        <svg {...common}>
          <rect x="6" y="24" width="52" height="16" rx="2" />
          <path d="M14 40v5M22 40v5M30 40v5M38 40v5M46 40v5" />
          <rect x="14" y="28" width="10" height="8" rx="1" />
          <rect x="30" y="28" width="10" height="8" rx="1" />
        </svg>
      )
    case 'hinge':
      return (
        <svg {...common}>
          <path d="M12 44h40" />
          <path d="M18 44L30 16" />
          <circle cx="18" cy="44" r="5" />
          <circle cx="46" cy="44" r="5" />
        </svg>
      )
    case 'trackpad':
      return (
        <svg {...common}>
          <rect x="10" y="16" width="44" height="32" rx="4" />
          <path d="M32 40v8" />
          <circle cx="40" cy="28" r="2" />
        </svg>
      )
    case 'fan':
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="22" />
          <circle cx="32" cy="32" r="5" />
          <path d="M32 27c0-9-14-9-10 1M37 32c9 0 9-14-1-10M32 37c0 9 14 9 10-1M27 32c-9 0-9 14 1 10" />
        </svg>
      )
    case 'backglass':
      return (
        <svg {...common}>
          <rect x="16" y="6" width="32" height="52" rx="5" />
          <rect x="22" y="12" width="12" height="12" rx="3" />
          <path d="M20 34l10 8-6 8" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <rect x="12" y="12" width="40" height="40" rx="5" />
          <path d="M24 32h16M32 24v16" />
        </svg>
      )
  }
}
