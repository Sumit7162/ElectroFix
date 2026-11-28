# FixFinder AI

**One picture. Every part. Every price. The right technician.**

A repair decision engine. The customer picks their device and what broke; FixFinder
compares the three real routes side by side and recommends one:

| Route | What it shows |
|---|---|
| **A — Buy the part online** | Indicative price per quality grade (Original / OEM / Compatible / Refurbished / Used) + typical fitting charge |
| **B — Nearby shop** | Verified local shops that handle this exact repair, with an estimate, then real quotes on request |
| **C — Brand service centre** | The published all-in price and turnaround. We earn nothing here — it is shown so the other two can be judged fairly |

The recommendation is rule-based and explainable: warranty status, device age,
whether the part is paired to the mainboard, repair risk, urgency, and whether the
repair is even worth it against the device's second-hand value.

---

## Current status — Phase 1 complete

- [x] **Phase 0** — schema, migrations, seed data
- [x] **Phase 1** — device/part picker, 3-way comparison, recommendation engine, quote
      request flow, shop dashboard
- [ ] **Phase 2** — photo upload, AI device + damaged-part detection (customer confirms)
- [ ] **Phase 3** — WhatsApp/SMS alerts to shops, lead-credit wallet, affiliate links
- [ ] **Phase 4** — shop verification, ratings, admin panel for price data
- [ ] **Phase 5** — Android app (Expo) on the same API

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind 4 · PostgreSQL 18 · Prisma 7 · Zod

## Running it

```bash
npm run dev       # http://localhost:3000
npm run build     # production build
```

Database connection lives in `.env` (`DATABASE_URL`). To reset and re-seed:

```bash
npx prisma migrate reset    # drops, re-migrates and re-seeds
npx prisma db seed          # re-seed only
npx prisma studio           # browse the data in a GUI
```

## Screens

| Route | Who it is for |
|---|---|
| `/` | Customer — pick device, brand, model, problem, pincode |
| `/compare/[device]/[part]` | Customer — the 3-way comparison and recommendation |
| `/request/new` | Customer — send one request to every matching nearby shop |
| `/request/[id]` | Customer — compare the quotes that came back, accept one |
| `/shop` | Shop — queue of matching requests, send a price |

## Data model

```
Brand ─< Device ─< PartPriceRef >─ PartType        online price ranges (column A)
                └< OfficialPrice >─ PartType       service-centre price (column C)
                                    LabourRate     fitting charge by part + category

Pincode          centroids, so distances work with no maps API
Shop             local shops, specialties[], lat/lng, rating      (column B)
ServiceCenter    brand centres by city                            (column C)

RepairRequest ─< Quote >─ Shop                     the quote flow
              └< Rating
```

## Important: the seed data is DEMO data

Every price, shop, phone number and service-centre address in `prisma/seed.ts` is a
**sample value** generated to make the screens work end to end. Shops are invented
names, not real businesses. **Replace all of it with verified local data before
showing this to a real customer.**

Prices are stored as a **range with an `asOf` date**, not a live price. That is
deliberate — it is honest, far easier to maintain than live stock, and still enough
for a customer to judge whether a local quote is fair.

## Known gaps (deliberate, scheduled for later phases)

- **No authentication.** `/shop` uses a shop picker instead of a login — Phase 4.
- **No photo upload or AI yet.** The customer picks the part from a list — Phase 2.
- **Shops are not notified.** Quotes only appear if someone opens `/shop` — Phase 3.
- **Local-shop figures on the comparison screen are estimates**, derived from the
  part reference price plus a shop margin. Real numbers come from actual quotes.

## Business notes carried into the build

- The service-centre column earns nothing and is shown anyway. That neutrality is
  what makes the recommendation believable — do not quietly drop it.
- Columns A and C work with zero shops signed up, so the site is useful on day one
  and improves as shops join. That is what avoids the usual marketplace cold start.
- Revenue later: affiliate commission on part links (column A), lead credits or a
  subscription from shops (column B).

## The Claude Bridge — swapping backends

Detection never talks to a provider directly. It goes through one interface with
three interchangeable backends, selected by `BRIDGE_BACKEND` in `.env`:

| Value | What runs | API key | Use for |
|---|---|---|---|
| `local` | the Claude Code CLI already logged in on this machine | no | development, demos |
| `api` | the Anthropic API (`claude-opus-5`, structured outputs) | yes | production |
| `off` | nothing — the manual picker only | no | fully offline |

```bash
# today - no key needed
BRIDGE_BACKEND="local"

# before real customers use it
BRIDGE_BACKEND="api"
ANTHROPIC_API_KEY="sk-ant-..."
```

**Important:** a Claude Code subscription is licensed for interactive developer
use, not for serving an application's end users. `local` is for building and
demoing. Switch to `api` before launch.

Measured on this machine: ~13.6 s for a new photo, ~0.4 s for a repeat (sha256
dedupe, no second call). Every call writes an `AiDetection` row so detection
accuracy can be measured against what customers actually confirmed.
