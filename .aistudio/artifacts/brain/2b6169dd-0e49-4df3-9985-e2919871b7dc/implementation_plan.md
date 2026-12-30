# YD Creative Hub — Full SRS v1.1 Completion Plan

This plan closes the remaining gaps between the current codebase (~78% feature-complete) and both attached SRS v1.1 specifications by wiring full Supabase PostgreSQL and private storage support alongside the local fallback, connecting the Admin CMS directly to every live public page, and completing the private delivery lifecycle and confirmation UX.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Because `SUPABASE_SERVICE_ROLE_KEY` is not yet configured, the application will remain fully usable in **local mode** right away and automatically switch to full **Supabase PostgreSQL + Private Storage** once you add the key in **Settings → Secrets**.

- **Confirmed — Scope:** Wire full Supabase persistence, connect the Admin CMS to live public pages, and complete the delivery/revision/confirmation workflow fixes.
- **Confirmed — Deliverable Storage:** Support **both** private Supabase Storage uploads (served via short-lived signed URLs) and validated external delivery links (e.g., Google Drive / Dropbox).
- **Confirmed — Delivery Link Protection:** Support an **optional expiration date** on private delivery links, with instant revoke and regenerate controls (no passcode required).
- **Confirmed — Supabase Key Guidance:** In your Supabase Dashboard, open project `ndkkwgedsisdkcsjqrvh` → **Settings → API Keys**. Copy either the **Secret key** (`sb_secret_...`) or the **Legacy `service_role` key** and save it in AI Studio **Settings → Secrets** as `SUPABASE_SERVICE_ROLE_KEY` (with `SUPABASE_URL=https://ndkkwgedsisdkcsjqrvh.supabase.co` and `BOOKING_STORAGE_MODE=supabase`). Then run the existing SQL migrations in Supabase's **SQL Editor** and create a **private** storage bucket named `private-deliverables`.

---

### 1. Overview & Core Concept

- **What It Does:** Completes YD Creative Hub into a unified, production-ready photography and video studio platform where bookings, projects, private galleries, deliverables, revisions, and website content all persist reliably in one place and stay in sync between the public site and the `/admin` dashboard.
- **Target Audience:**
  - *Studio visitors & clients:* Browse live studio offerings, submit validated booking requests, open expiring private delivery links to preview/download finished files, and submit revision requests.
  - *YD Production administrators:* Manage inquiries, projects, private galleries, file versions, revision decisions, and live public site content without code changes.
- **Key Value:** Eliminates the split between local demo files and Supabase, makes Admin CMS edits appear immediately on the public site, and protects client media with private signed links and optional expiry dates.

---

### 2. User Experience & Visual Design

- **Key User Flows:**
  1. **Live Website Content Updates:** An admin edits services, portfolio items, About narrative, contact phones, or social/map links in `/admin` and saves. Every corresponding public page (Home, About, Services, Portfolio, Project Detail, Contact, Header/Footer) reflects only **published** items right away.
  2. **Booking → Project → Delivery Flow:** Confirmed bookings convert into tracked internal projects. Inside a project's private gallery, the admin can upload photos/videos to private storage, attach external links, toggle preview/download permissions, **replace/upgrade a file version**, reorder items, set an **optional expiry date**, mark the gallery as delivered, and copy or revoke the shareable link.
  3. **Revision-to-Updated-File Loop:** Clients submit revision requests against specific files and receive a clear "received, pending review" acknowledgement. Admins accept, decline, or request clarification with internal notes, and can upload the revised deliverable directly linked to that revision so the client immediately sees the updated version (`v2`, `v3`, etc.).
  4. **Safe Confirmation Dialogs:** Every destructive action (deleting a service, portfolio item, or deliverable; revoking or regenerating a delivery link) opens a clean **in-app confirmation modal** matching the studio theme instead of native browser dialogs (which can be blocked inside embedded previews).
- **Visual Identity & Theme:** Preserves the exact existing YD Creative Hub design system—alternating deep charcoal/dark sections and crisp light editorial sections, warm amber/orange accent highlights, bold display typography, generous spacing, and existing dark/light mode and English/Amharic toggle behavior.
- **Interactive Feedback & Motion:** Clear inline toast/banner feedback on every save, upload, permission change, and error state; disabled/loading states to prevent duplicate clicks; expired or revoked delivery links show a polite explanatory card with studio contact links; respects reduced-motion preferences.

---

### 3. Key Product Decisions & Trade-Offs

- **Dual-Mode Unified Backend (Supabase + Local Fallback):**
  - *Chosen Approach:* Route **all** data entities (bookings, projects, galleries, deliverables, revisions, and CMS content) and file storage through a single storage adapter that uses Supabase PostgreSQL + private Supabase Storage whenever configured, and gracefully uses the local store when running without Supabase keys.
  - *Why:* Lets you test every completed SRS feature immediately while ensuring zero data loss on container restarts once your Supabase secret key is added.
  - *Alternatives Considered:* Supabase-only would block local preview until the key is located; local-only fails production persistence requirements.
- **Private Signed Delivery Access (Never Public Buckets):**
  - *Chosen Approach:* Private uploaded files stay in a private Supabase Storage bucket (or confined local private directory in local mode) and are served only through server-verified token routes that check active status, expiration timestamp, and per-file preview/download flags.
  - *Why:* Guarantees client photos and videos can never be guessed or indexed through public URLs (fulfilling BR-03, BR-04, CL-18).
  - *Alternatives Considered:* Public bucket URLs with hidden names would violate the SRS privacy rules.
- **Dynamic Live CMS Overlay with Safe Defaults:**
  - *Chosen Approach:* Server components load CMS overrides on demand (dynamic rendering) and merge them safely over the verified baseline studio profile, filtering out unpublished services and portfolio projects while leaving missing optional social/map links hidden.
  - *Why:* Keeps the site fast and populated on first launch while making every admin edit live immediately without redeployment.
  - *Alternatives Considered:* Hardcoded static exports would prevent admin edits from ever showing up.
- **Optional Link Expiry (No Passcode):**
  - *Chosen Approach:* Enforce the existing `expires_at` timestamp consistently in both the delivery viewer and file-download APIs, and add clear expiry date picker, extend, and clear controls in the Admin dashboard.
  - *Why:* Directly matches your choice for BR-04 and keeps the client delivery experience one-click simple.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

```text
┌───────────────────────────┐        ┌───────────────────────────────────────────┐
│  Public Browser & Clients │        │          Admin Browser (/admin)           │
│  Home / Services / Book   │        │  Bookings / Projects / Galleries / CMS    │
│  Portfolio / Delivery     │        │  In-App Confirm Modals & Version Uploads  │
└─────────────┬─────────────┘        └─────────────────────┬─────────────────────┘
              │ HTTPS / JSON                               │ HTTPS + HttpOnly Cookie
              ▼                                            ▼
┌────────────────────────────────────────────────────────────────────────────────┐
│                        Next.js Server Routes & RSC Pages                       │
│  • Public Pages ◄── Live CMS Reader (published services, portfolio, profile)   │
│  • Booking API  ──► Validation + Rate Limit + Duplicate Guard + Ref Generator  │
│  • Delivery API ──► Token Check (Active + Not Expired) + File Permission Gate  │
│  • Admin APIs   ──► Auth Guard + CSRF Origin Check + Login Rate Limiter        │
└─────────────────────────────────────┬──────────────────────────────────────────┘
                                      │ Unified Repository Layer
                       ┌──────────────┴──────────────┐
                       ▼                             ▼
        ┌──────────────────────────────┐  ┌─────────────────────────────┐
        │   Supabase Mode (Production) │  │   Local Mode (No Key Yet)   │
        │  • PostgreSQL Tables (001/002│  │  • Confined JSON Data Store │
        │    + sort_order & rev link)  │  │  • Private Local Directory  │
        │  • Private Storage Bucket    │  │    (strict path confinement)│
        │    with short-lived signed   │  └─────────────────────────────┘
        │    download/preview URLs     │
        └──────────────────────────────┘
```

- **Data Model & State:**
  - *Bookings:* Reference number, customer details, services, event date/location, status (`NEW`, `REVIEWING`, `CONTACTED`, `CONFIRMED`, `CANCELLED`, `ARCHIVED`), internal notes, and duplicate-prevention key.
  - *Projects:* Linked 1-to-1 with a confirmed booking, internal status workflow (hidden from clients), and delivery notes.
  - *Delivery Galleries:* Secure token, active flag, optional expiration date (`expires_at`), and delivered timestamp.
  - *Deliverables:* Gallery/project link, filename, media type, storage mode (`supabase`, `local`, or `external`), version number, display order (`sort_order`), optional link to the source revision request, and preview/download flags.
  - *Revision Requests:* Linked to project/gallery and optional deliverable, client description/explanation, decision (`PENDING`, `ACCEPTED`, `DECLINED`, `CLARIFICATION_REQUESTED`), admin notes, and response details.
  - *Website Content Overrides:* Published/unpublished services, portfolio items, About story, phone numbers, verified social links, and location details.
- **Interactive Component & State Mapping:**
  - *Admin CMS Panel:* Adds full editing for About headline/story, phone numbers, and verified social/map URLs, plus an in-app confirmation modal before deleting any service or portfolio item. Saves trigger server cache revalidation so public routes update immediately.
  - *Admin Gallery & Deliverable Manager:* Adds optional expiry date selector (set/clear), drag-free move up/down ordering controls, inline "Replace / Upload New Version" action (increments `version` and notifies client view), external link validation, and in-app confirm dialogs for delete/revoke/regenerate.
  - *Admin Revisions Panel:* Adds a direct "Upload Revised File" action tied to accepted revisions, automatically updating the deliverable version history and keeping revision decisions logged.
  - *Admin Sign-In & Auth:* Adds per-IP login rate limiting with clear retry timing, and iframe-compatible cookie settings so `/admin` stays signed in smoothly inside preview and production HTTPS frames.
  - *Public Pages & Delivery View:* Server components render live published CMS records (showing clean empty states when a category has no published items). The private delivery page displays file version badges, clearly enforces expiry timestamps, handles signed redirects for private Supabase Storage files, and gracefully handles unavailable files.
- **Security Safeguards:**
  - Database service keys stay strictly server-side with zero exposure to browser bundles or public APIs; external links are validated to allow only standard `http`/`https` URLs, and local storage paths are strictly confined inside the private data directory.
  - Admin mutations verify signed server sessions and same-origin request headers, and the sign-in endpoint enforces rate limiting against repeated attempts.
  - All database queries use parameterized Supabase client operations with Row Level Security blocking public table access, and private deliverables are never exposed through public buckets or portfolio routes.
- **Supabase Setup Addendum:**
  - Extends the existing SQL migration with a small incremental migration adding `sort_order` and `replaced_from_id` / `revision_id` columns on `deliverables` (and clear setup instructions in `README.md` showing where to find the key and create the private `private-deliverables` bucket).
