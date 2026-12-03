import type { Metadata } from 'next'
import Link from 'next/link'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ElectroFix — find the right part, price and repairer',
  description:
    'Compare the cost of buying the part yourself, a nearby repair shop, and the brand service centre — then see which one to pick.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geist.variable} antialiased min-h-screen flex flex-col`}>
        <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-pink text-sm font-bold text-white">
                E
              </span>
              <span className="grad text-[15px] font-bold tracking-tight">ElectroFix</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href="/catalog" className="rounded-lg px-3 py-1.5 text-muted transition hover:bg-surface-2 hover:text-pinksoft">
                Catalogue
              </Link>
              <Link href="/" className="rounded-lg px-3 py-1.5 text-muted transition hover:bg-surface-2 hover:text-pinksoft">
                Find my repair
              </Link>
              <Link href="/identify" className="rounded-lg px-3 py-1.5 text-muted transition hover:bg-surface-2 hover:text-pinksoft">
                Photo
              </Link>
              <Link href="/shop" className="rounded-lg px-3 py-1.5 text-muted transition hover:bg-surface-2 hover:text-pinksoft">
                For shops
              </Link>
              <Link href="/outbox" className="rounded-lg px-3 py-1.5 text-muted transition hover:bg-surface-2 hover:text-pinksoft">
                Outbox
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-16 border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="grad">ElectroFix</span>
              <span className="text-muted">
                — find the right part, the right price, the right hands.
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-muted">
              Shops shown beside your results are real businesses from OpenStreetMap, measured from
              your position; confirm hours and phone numbers on Google Maps before travelling.
              Authorised service centres are looked up live rather than stored. Part prices marked
              <span className="chip chip-cyan mx-1">Verified</span> come from a published source;
              those marked <span className="chip chip-yellow mx-1">Estimate</span> are derived from
              the market tier and still need checking.
            </p>
          </div>
        </footer>
      </body>
    </html>
  )
}
