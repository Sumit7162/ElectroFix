/** Shows WHERE on the device the part sits, so the customer can match it
 *  against the damage they can actually see. */
export default function DeviceDiagram({
  category, hotspot, className = 'h-40 w-full',
}: { category: string; hotspot?: string | null; className?: string }) {
  const hit = 'fill-pink/25 stroke-pink'
  const base = 'fill-none stroke-current'
  const on = (k: string) => (hotspot === k ? hit : base)

  if (category === 'LAPTOP') {
    return (
      <svg className={className} viewBox="0 0 200 130" strokeWidth="2" strokeLinejoin="round">
        {/* lid + screen */}
        <rect x="38" y="8" width="124" height="78" rx="4" className={base} />
        <rect x="46" y="16" width="108" height="62" rx="2" className={on('screen')} />
        {/* base */}
        <path d="M18 112h164l-10-26H28z" className={base} />
        <rect x="52" y="90" width="96" height="14" rx="2" className={on('keyboard')} />
        <rect x="86" y="106" width="28" height="4" rx="2" className={on('trackpad')} />
        {/* hinge */}
        <path d="M38 86h124" className={on('hinge')} strokeWidth="4" />
        {/* side port */}
        <rect x="14" y="98" width="8" height="5" rx="1" className={on('port')} />
        {/* internals marker */}
        {hotspot === 'inside' && (
          <rect x="60" y="92" width="80" height="12" rx="2" className={hit} strokeDasharray="4 3" />
        )}
      </svg>
    )
  }

  return (
    <svg className={className} viewBox="0 0 200 130" strokeWidth="2" strokeLinejoin="round">
      {/* front */}
      <rect x="26" y="10" width="66" height="112" rx="10" className={base} />
      <rect x="32" y="22" width="54" height="88" rx="3" className={on('screen')} />
      <circle cx="59" cy="16" r="2.5" className={on('front-camera')} />
      <rect x="47" y="113" width="24" height="4" rx="2" className={on('button')} />
      {/* back */}
      <rect x="108" y="10" width="66" height="112" rx="10" className={on('back')} />
      <rect x="116" y="18" width="24" height="26" rx="6" className={on('rear-camera')} />
      <circle cx="123" cy="25" r="4" className={on('rear-camera')} />
      <circle cx="133" cy="25" r="4" className={on('rear-camera')} />
      <circle cx="123" cy="36" r="4" className={on('rear-camera')} />
      <circle cx="141" cy="70" r="9" className={on('fingerprint')} />
      {/* bottom edge: charging port + speaker */}
      <rect x="49" y="119" width="20" height="4" rx="2" className={on('port')} />
      <rect x="72" y="119" width="12" height="4" rx="2" className={on('speaker')} />
      {/* side buttons */}
      <rect x="92" y="38" width="3" height="18" rx="1.5" className={on('button')} />
      {/* internals */}
      {hotspot === 'inside' && (
        <rect x="114" y="52" width="54" height="56" rx="4" className={hit} strokeDasharray="4 3" />
      )}
      <text x="59" y="129" textAnchor="middle" className="fill-current" fontSize="7" stroke="none">front</text>
      <text x="141" y="129" textAnchor="middle" className="fill-current" fontSize="7" stroke="none">back</text>
    </svg>
  )
}
