# ReadyToWork — Dev handoff (essentials)

Short onboarding for another engineer. Not a full product bible.

## What this is

Bilingual (EN/AR) hiring marketplace on **Next.js + Payload CMS 3 + Postgres (Supabase)**, deployed on **Vercel**.

Main actors:

| Kind | Login as | Frontend area |
|------|----------|----------------|
| Candidate | `candidates` collection | candidate dashboards / profile / interviews |
| Employer | `employers` collection | employer jobs / interviews / plans |
| Moderator | `users.role = moderator` | `/moderator` (approve interviews; approve = confirmed) |
| Admin | `users.role = admin` | Payload `/admin` |
| Blog editor | `users.role = blog-editor` | Payload blog collections only |

Auth deep-dive: `docs/USER_ROLES_AND_AUTH_ARCHITECTURE.md`  
ReadyBot (optional AI): `docs/READYBOT.md` — skip if not working on it.

## Repo & app root

- Git root: `RTWPAYLOADCMS`
- App: `rtw-main/my-saas-platform`
- Package manager: **pnpm**
- Node: 20+ recommended

```bash
cd RTWPAYLOADCMS/rtw-main/my-saas-platform
pnpm install
# copy secrets into .env (ask owner; do not commit)
pnpm db:migrate
pnpm dev
```

- Site: `http://localhost:3000`
- CMS: `http://localhost:3000/admin`
- Locales: `/en/...`, `/ar/...` (`messages/en.json`, `messages/ar.json`)

## Critical env (names only)

Ask the owner for values. Never commit `.env`.

**Required to boot**
- `DATABASE_URI` (or `DATABASE_URL`) — Postgres
- `PAYLOAD_SECRET`
- `NEXT_PUBLIC_SERVER_URL` / `APP_URL`

**Common integrations**
- Email: `RESEND_API_KEY`, `EMAIL_FROM`
- Media: Vercel Blob `BLOB_READ_WRITE_TOKEN` and/or S3/R2 keys
- Payments: `MYFATOORAH_TOKEN`, `MYFATOORAH_API_URL`
- SMS OTP: `TAQNYAT_BEARER_TOKEN`, `TAQNYAT_SENDER`
- OAuth (if used): Google / LinkedIn client IDs
- Supabase client (if used): `NEXT_PUBLIC_SUPABASE_*`, service role
- ReadyBot / WhatsApp / OpenAI — only if touching AI

Local OTP bypass may exist via `OTP_DEV_BYPASS` — treat carefully.

## Day-to-day commands

| Command | Use |
|---------|-----|
| `pnpm dev` | Dev server |
| `pnpm devsafe` | Clear `.next` then dev |
| `pnpm generate:types` | After collection/schema field changes |
| `pnpm db:migrate` | Custom SQL (`supabase/migrations`) then Payload migrations |
| `pnpm db:status` | Migration status |
| `pnpm migrate:create` | New Payload migration |
| `pnpm ci` | What Vercel runs: migrate + build |
| `pnpm lint` | Lint |

**Deploy:** Vercel `buildCommand` = `pnpm run ci` (`vercel.json`). Migrations run on build — be careful with prod DB.

## Where to look in code

```
src/
  app/[locale]/(frontend)/
    (site)/          # public marketing pages
    (auth)/          # login / register
    (admin)/         # authenticated app (candidate, employer, moderator, …)
  app/(payload)/     # Payload admin UI
  collections/       # Payload schema (Candidates, Employers, Interviews, Plans, …)
  components/        # UI by domain (candidate/, admin/, …)
  lib/               # server actions & domain logic
    currentUserType.ts   # who is logged in
    candidate/ interviews/ employer/ billing / myfatoorah
  migrations/        # Payload migrations
supabase/migrations/ # hand-written SQL (tracked in app_migrations)
messages/            # next-intl EN/AR
```

Start points for common work:

- Interview moderation: `src/lib/admin/interview-moderation.ts`, `PendingInterviewsPage`
- Candidate interviews: `src/lib/candidate/interviews.ts`, `CandidateInterviewsPage`
- Candidate signup / Other job: candidate registration components + `Candidates` collection
- Billing / plans: `src/lib/billing.ts`, `myfatoorah.ts`, `Plans` / `Purchases`
- Roles & redirects: `src/lib/currentUserType.ts`, `src/lib/redirects.ts`

## Product rules that bite new devs

1. **Three auth collections** — `users`, `candidates`, `employers`. Don’t assume one User table.
2. **Moderator ≠ Payload admin** — moderators use the frontend panel only.
3. **Interview confirm** — moderator approve confirms the interview; candidates do **not** Accept/Reject.
4. **`primary_skill_id` can be null** — “Other” job signup; prod needed a nullable column migration.
5. **i18n** — user-facing strings go in `messages/*.json`, not hardcoded English only.
6. **Migrations** — schema changes need Payload migrate and sometimes `supabase/migrations/*.sql`. Run `pnpm db:migrate` before assuming local matches prod.
7. **Single session** — cookie `rtw-sid` must match DB `sessionId` or auth clears.

## Out of scope unless asked

- ReadyBot / ESCO / embeddings / WhatsApp agent (`src/readybot`, `collections/esco`)
- Billing invoices under `docs/reports/` (client ops, not runtime)

## Safe first tasks for a new collaborator

1. Run locally against a **non-prod** DB.
2. Create one candidate + one employer + one moderator user; walk interview request → moderator approve.
3. Change a small UI string in EN + AR and verify both locales.
4. Read `USER_ROLES_AND_AUTH_ARCHITECTURE.md` before touching auth/middleware.

## Contacts / access to request

- GitHub: `UmarKinoo/RTWPAYLOADCMS`
- Vercel project + env
- Supabase/Postgres connection (prefer staging)
- Resend / MyFatoorah / Taqnyat sandboxes if testing those flows

---

Keep this file short. If something becomes tribal knowledge twice, add one bullet here — don’t turn it into a novel.
