import type { Metadata } from 'next'
import Link from 'next/link'
import { Geist } from 'next/font/google'
import LogoMark from '@/components/LogoMark'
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
        <header className="sticky top-0 z-40 border-b border-line bg-surface">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <LogoMark id="logo-header" className="h-9 w-9" />
              <span className="grad text-lg font-bold tracking-tight">ElectroFix</span>
            </Link>
            <form action="/catalog" className="order-last flex w-full sm:order-none sm:w-auto sm:flex-1">
              <input
                name="q"
                type="search"
                maxLength={80}
                placeholder="Search phones and laptops"
                aria-label="Search phones and laptops"
                className="min-w-0 flex-1 rounded-l-xl border border-r-0 border-line bg-surface-2 px-4 py-2.5 text-sm focus:border-pink focus:outline-none"
              />
              <button className="rounded-r-xl bg-pink px-5 text-sm font-semibold text-white hover:bg-pinksoft">
                Search
              </button>
            </form>
            {/* a plain link: prefetching this page would pop up its password box everywhere */}
            <a href="/shop" className="ml-auto shrink-0 text-sm font-medium hover:text-pinksoft">
              For shops
            </a>
          </div>
          <nav className="border-t border-line">
            <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto whitespace-nowrap px-4 py-2 text-sm">
              {[
                ['/catalog', 'All products'],
                ['/catalog?cat=PHONE', 'Phones'],
                ['/catalog?cat=LAPTOP', 'Laptops'],
                ['/#parts', 'Spare parts'],
                ['/#find-repair', 'Find my repair'],
                ['/identify', 'Search by photo'],
                ...(process.env.NODE_ENV === 'production' ? [] : [['/outbox', 'Outbox']]),
              ].map(([href, label]) => (
                <Link key={href} href={href} className="text-muted transition hover:text-pinksoft">
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-16 border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <LogoMark id="logo-footer" className="h-6 w-6" />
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
