# YD Creative Hub — MVP (Version 1.0)

Official public-facing web application and booking-request backend for **YD Production (Photography and Video)** in **Dilla, Ethiopia**, implemented from the **YD Creative Hub Software Requirements Specification (SRS)** and Addendum UI Visual Direction.

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4 (split dark/light section rhythm, warm amber accent, `prefers-reduced-motion` support)
- **Form & Validation:** React Hook Form + Zod (`src/lib/booking-schema.ts` shared on client and server)
- **Backend & Database:** Next.js Route Handler (`POST /api/bookings`) + Supabase PostgreSQL (`supabase/migrations/001_create_booking_requests.sql`), with local JSON persistence (`BOOKING_STORAGE_MODE=local`) for pre-Supabase local demo testing
- **Tests:** Vitest (`src/lib/__tests__/booking.test.ts`)

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. In `.env.local`, `BOOKING_STORAGE_MODE=local` stores booking inquiries locally in `.data/bookings.json` so you can test the full booking flow immediately.

## Connecting Supabase PostgreSQL

1. Create a Supabase project and run [`supabase/migrations/001_create_booking_requests.sql`](./supabase/migrations/001_create_booking_requests.sql) in the SQL Editor.
2. Update `.env.local` (or hosting environment variables on Vercel):
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   BOOKING_STORAGE_MODE=supabase
   ```
3. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code (`NEXT_PUBLIC_*`). Public `GET /api/bookings` returns `405 Method Not Allowed`, and RLS blocks `anon`/`authenticated` selects on `booking_requests`.

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

## Client Content & Approval Notes (SRS Appendix C)

All public business details live in [`src/content/siteContent.ts`](./src/content/siteContent.ts):
- Verified details already included from client uploads: **YD Production**, **Photography and Video**, *"Capture Your Special Moments!"*, **Dilla, Ethiopia**, phone numbers **0916445202** / **0910893008**, handles **@yd.productio** / **@dillayd**, circular logo, and dark navy studio banner.
- Optional verified external URLs (`NEXT_PUBLIC_TIKTOK_URL`, `NEXT_PUBLIC_TELEGRAM_URL`, `NEXT_PUBLIC_WHATSAPP_URL`, `NEXT_PUBLIC_MAP_URL`) can be added in `.env.local` without code edits once confirmed.
- Client portfolio galleries (`Photography`, `Videography`, `Weddings & Ceremonies`, `Baby Showers & Milestones`) render clean empty-state messaging until approved client media and permissions are added.
