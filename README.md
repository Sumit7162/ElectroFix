# ElectroFix

**Find the right part, the right price, and the right hands.**

A repair decision engine. The customer picks their device and what broke; ElectroFix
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

## Current status — Phase 3 (alerts + quote reading) complete

- [x] **Phase 0** — schema, migrations, seed data
- [x] **Phase 1** — device/part picker, 3-way comparison, recommendation engine, quote
      request flow, shop dashboard
- [x] **Phase 2** — photo upload, AI device + damaged-part detection (customer confirms)
- [x] **Phase 3a** — WhatsApp/SMS alerts to matching shops, free-text → structured quote
- [ ] **Phase 3b** — lead-credit wallet, affiliate part links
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

## Photos

Device photos are in `public/devices`, part photos in `public/parts`. They come from
Wikimedia Commons; authors, licences and sources are in `src/lib/device-photos.json` and
`src/lib/part-photos.json`. **Most licences require the credit shown beside the photo, so
do not remove it.** A model without a matching photo keeps its drawn picture.

Re-seeding clears the device photos. Put them back with:

```bash
npx tsx scripts/apply-device-photos.ts
```

## Specifications

`src/lib/device-specs.json` holds processor, RAM, storage and other specs. Each entry names its
source and links to it. They are read from the file, so nothing needs re-applying after a seed.

## Device prices

`src/lib/device-prices.json` holds each price with its kind (Flipkart listing, online price,
last price when new, or estimate) and date. Prices were collected from published datasets in
December 2026 and **do not update themselves**. After re-seeding, put them back with:

```bash
npx tsx prisma/device-prices.ts        # rough estimates for every model
npx tsx scripts/apply-device-prices.ts # collected prices on top
```

## Deploying to Vercel

The app needs a hosted PostgreSQL database. It uses Supabase in Ireland, so `vercel.json` runs the app in Dublin, next to it.
Copy the local database into it once, which brings the catalogue, prices and photos along:

```bash
pg_dump --no-owner --no-acl --exclude-table-data='"AiDetection"' "$LOCAL_URL" | psql -v ON_ERROR_STOP=1 "$CLOUD_URL"
```

Use the direct (not pooled) address for the copy. Settings in Vercel:

| Name | Value |
|---|---|
| `DATABASE_URL` | the "Transaction pooler" address (port 6543), ending in `?uselibpqcompat=true&sslmode=require` |
| `STAFF_PASSWORD` | a long password for `/shop` and `/outbox`; without it they stay closed |
| `APP_URL` | the public address of the site |
| `NOTIFY_BACKEND` | `outbox` until a WhatsApp or Twilio account exists |
| `BRIDGE_BACKEND` | `off`, or `api` together with `ANTHROPIC_API_KEY` |
| `NEXT_PUBLIC_*` | as in `.env.example` |

`BRIDGE_BACKEND=local` cannot work there: it uses the Claude Code on your own machine.

## Screens

| Route | Who it is for |
|---|---|
| `/` | Customer — pick device, brand, model, problem, pincode |
| `/compare/[device]/[part]` | Customer — the 3-way comparison and recommendation |
| `/request/new` | Customer — send one request to every matching nearby shop |
| `/request/[id]` | Customer — compare the quotes that came back, accept one |
| `/shop` | Shop — queue of matching requests, send a price in plain words |
| `/outbox` | You — every alert sent to a shop, with status and retry |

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
              └< Notification >─ Shop               the alert outbox (phase 3)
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
- **Seeded shops have no phone number.** Sample rows carry the placeholder
  `not verified` on purpose, so nobody can message an invented business. The
  development outbox still renders their alert; a live provider fails them.
- **No lead credits or affiliate links yet** — Phase 3b.
- **Local-shop figures on the comparison screen are estimates**, derived from the
  part reference price plus a shop margin. Real numbers come from actual quotes.

## Business notes carried into the build

- The service-centre column earns nothing and is shown anyway. That neutrality is
  what makes the recommendation believable — do not quietly drop it.
- Columns A and C work with zero shops signed up, so the site is useful on day one
  and improves as shops join. That is what avoids the usual marketplace cold start.
- Revenue later: affiliate commission on part links (column A), lead credits or a
  subscription from shops (column B).

## Shop alerts — swapping providers

When a request comes in, every shop that handles that part and whose service
radius reaches the customer is messaged — nobody has to sit on `/shop` waiting.

Sending is one interface with three backends plus off, selected by
`NOTIFY_BACKEND` in `.env`:

| Value | What runs | Account | Use for |
|---|---|---|---|
| `outbox` | nothing leaves the machine; every message lands in `/outbox` | no | development, demos |
| `twilio` | Twilio WhatsApp or SMS, over the plain REST API | yes | production |
| `whatsapp` | Meta WhatsApp Cloud API, direct | yes | production |
| `off` | no alerts at all | no | — |

The outbox row is written **before** the provider is called, so a crash
mid-send leaves a `QUEUED` row to retry, never a silently lost alert. Each
alert carries a `dedupeKey` of `kind:request:shop`, so a retry or a double
fan-out can never message a shop twice about the same job.

**On WhatsApp templates:** outside the 24 hours after a shop last messaged you,
Meta only delivers a pre-approved template — a shop that has never replied will
not receive a free-form alert. That is Meta's rule, not ours. Set
`WHATSAPP_TEMPLATE` (or Twilio's equivalent) before launch; the Twilio sandbox
sidesteps it for testing only.

Alerts never include the customer's phone number. The shop earns that by
quoting and winning — which is also what makes the lead worth charging for in
Phase 3b.

## The Claude Bridge — swapping backends

The bridge does two jobs: it reads a photo (Phase 2), and it reads a shop's
free-text price into the quote form (Phase 3). Neither talks to a provider
directly — both go through one interface with three interchangeable backends,
selected by `BRIDGE_BACKEND` in `.env`:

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
dedupe, no second call); ~7 s to read a free-text quote. Every photo call
writes an `AiDetection` row so detection accuracy can be measured against what
customers actually confirmed.

### Reading a shop's own words

A shop types `original screen 4.5k plus 600 fitting, 1 year warranty, ready
tomorrow` and the quote form fills itself — 4500 / 600 / ORIGINAL / 12 months /
24 hours. `2.5k`, `same day`, `tomorrow` and `fitting free` all resolve.

Two limits are deliberate:

- **It never submits a quote.** It fills the fields; the shop reviews every one
  and presses send. A misread price costs nothing.
- **A field the shop did not mention comes back `null`**, not a guess and not
  `0`. The form keeps its own default and says which fields were not given.

The market reference price goes into the prompt only so a missing or extra
digit can be flagged — the model is told, in as many words, never to move the
shop's price towards it.
