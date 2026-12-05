# PAHAD website

The official website and admin panel of **PAHAD: Participatory Action for Holistic Advancement & Development**, an independent, non-partisan, non-profit community development institution working across the Darjeeling and Kalimpong hills, the Terai, the Dooars and the wider Himalayan region.

**Stack:** Next.js 16 (React 19, App Router, Cache Components) · Tailwind CSS 4 · Postgres on Neon (via Vercel) · Cloudflare R2 for uploads · hosted on Vercel · code on GitHub.

Media partner: [Gorkha TV](https://gorkhatv.site) · News partner: [Khabar Darjeeling](https://khabardarjeeling.in)

---

## What's inside

**Public website**: Home, About, Vision & Mission, Values & Principles, Our Story (DSSCOLONY → PAHAD), Governance (organogram), Transparency & Documents, Areas of Work, Programmes, Knowledge & Research, News, Events, Gallery, Partners, Get Involved, Membership application, Contact, Privacy and Terms. Every page works on phones.

**Admin panel** (`/admin`), following the *PAHAD Admin Panel Master Instruction Chart* (17 Nov 2026):

| Code | Role | Tier | In short |
|---|---|---|---|
| LA + L1 A | Founder-Owner & President | Apex / Governing Body | One locked account (`OWNER_EMAIL`): full control, structure, appointments, finance approval. |
| L1 B | General Secretary | Governing Body | Records, notices, L6 member roll. Views roles and structure; read-only finance. |
| L1 C | Joint / Additional Secretary | Governing Body | Assists the General Secretary. |
| L1 D | Treasury | Governing Body | Records and verifies finance entries (receipt required). |
| L1 E | Additional Members of GB | Governing Body | Max 5 active. |
| SL | Chief Executive Director | Secretariat | Secretariat Level: records and member roll, circulars and notices, messages and tasks; coordinates active Directorates. One seat. |
| L2 E2–E3 | Executive Secretary, Record Officer | Executive Body | One seat each, toggled by the President. |
| L3 D0 | Managing Director | Directorate | Departments, content, members and tasks in their Directorate. |
| L4 D1 | Department Head | Department | Programmes and work in their Department. |
| L5-1 | Project Coordinator | Programme | Projects in their Programme: add, archive, mark completed. |
| L6 | Members of General Assembly | General Assembly | Uploads for review; tagged to a G4 GP/Ward. |
| SYS | Website Administrator | Technical support | Website appearance only; no executive authority, no finance (`SYS_EMAILS`). |
| C1A / C1B / H1 | Creator (FRAME) / Contributor (TATWA) / Honorary | Associates | Submit videos and photos (C1A) or writing (C1B) for review; H1 advises. No voting rights. |

**Structure** (Admin → Structure): Directorates (with ON/OFF activation), Departments, Programmes, Projects, official Designations and geographical units G1 District → G2 Subdivision → G3 Block → G4 GP/Ward. Admin and member forms use cascading dropdowns; scoped leaders only see their own unit and area.

The full permission matrix is on **Admin → Admin Team**, generated from [`src/lib/permissions.ts`](src/lib/permissions.ts), the single source of truth checked by every server action. Every change is logged with before/after values; authors are notified when others edit or remove their content.

**Finance** (Admin → Finance): the Treasurer records income, expenses, donations and dues, each with a required receipt. The Governing Body approves or rejects; approved entries are locked, and changes, deletions and Treasurer exports go through Governing Body approval. Amounts at or above a threshold set by the President need both the President and the General Secretary. Every step is appended to a Google Sheet and receipts are filed in Google Drive owned by `pahad.org@gmail.com`; see [`google-apps-script/README.md`](google-apps-script/README.md).

**Home page** (Admin → Home Page, President only): up to 5 Hero slides (image or silent YouTube / Google Drive video, label, title, description, button, overlay, text position, desktop and phone images, draft / publish, hide, reorder, scheduled publish and expiry, preview). The Hero slides sideways every 4 seconds with no arrows or dots. The same screen sets the header asset (an image or custom HTML where the prayer flags were), manages the six-directorate showcase (TATWA, NEEV, RISE, FRAME, CIVIC, ARTHA: name, meaning, area, focus areas, spine pattern, link; add, edit, remove, hide, reorder) and the footer links.

**News submissions** (`/submit-news` → Admin → News Submissions): anyone can send local news with photos through a PAHAD-styled form that explains, and asks consent for, distribution to Khabar Darjeeling and other media partners. The SYS Website Administrator (and the President) review, edit, approve or set aside each story, with a "Copy for Khabar Darjeeling" button. With `NEWS_FEED_TOKEN` set, **approving a story posts it on Khabar Darjeeling automatically**: PAHAD sends it, signed, to the Khabar worker's `POST /partner-news/pahad` (khabar-redesign repo; the worker needs the same value as `PAHAD_WEBHOOK_SECRET`), which publishes it with its photos and returns the article link shown in the dashboard. A "Send to Khabar Darjeeling now" button retries a failed post. Approved stories are also listed at `GET /api/news/feed` (Bearer `NEWS_FEED_TOKEN`). Contact details never leave PAHAD; the sender's name only with their consent.

**Page modules** (Admin → FRAME, TATWA, Events Page; the President, L1, or people allowed): **FRAME** (`/frame`) is a streaming-style showcase of every video, with a hero player, featured posters, contributor filter and category rows; each video's category, maker, credit, length, year and poster are set in Admin → Videos (`/films` and `/media` redirect there); **TATWA** (`/tatwa`) is a revolving book catalog of all written content (articles, poetry, research and resources) with search, topic filters and a preview window (`/writings` redirects there); **Events** (`/events`) is a 3D event carousel (coverflow, arc fan or depth stack) of PAHAD events and verified PAHAD+ community events, with category, location and saved filters. For each page the dashboard sets the order of its sections, their headings, which ones show and how many items. Any post or video can be featured on any of them from Admin → Featured / Videos. `pahad.org/FRAME`, `/TATWA` and `/Events` also work.

Website forms (membership, contact, ideas and volunteering) save straight into the admin panel: applicants appear under **Members → Applicants**, and messages appear under **Messages**.

Admins with Pages permission can create standard website pages at `/<slug>` or independent full-document HTML pages at `/pages/<slug>` (up to 250,000 characters, rendered in a sandbox without the PAHAD header or footer). Standard pages can collect published posts by category/label and accept YouTube and Featured placements from their respective admin modules.

---

## Run it on your computer

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no `DATABASE_URL` set, the site uses a local file database (`.data/pahad-db.json`, never committed) with nine **local-only demo accounts**, one per level:

| Email | Level |
|---|---|
| `superadmin@pahad.local` | LA / L1 A Founder-Owner & President |
| `gs@pahad.local` | L1 B General Secretary |
| `admin@pahad.local` | SL Chief Executive Director (Secretariat) |
| `treasurer@pahad.local` | L1 D Treasury |
| `director@pahad.local` | L3 D0 Managing Director (Media, Communications and Cultural Documentation) |
| `sys@pahad.local` | SYS Website Administrator |
| `editor@pahad.local` | L6 Member of General Assembly |
| `creator@pahad.local` | C1A Creator (FRAME) |
| `writer@pahad.local` | C1B Contributor (TATWA) |

The shared demo password is `DEV_PASSWORD` in [`src/lib/db/seed.ts`](src/lib/db/seed.ts). These accounts are never created on Vercel or when a real database is connected. To start over locally, delete the `.data` folder.

---

## Put it online (GitHub → Vercel → Neon → Cloudflare)

1. **GitHub**: push this repository (already set up as `limbunowan1234-cell/PAHAD`).
2. **Vercel**: *Add New → Project → Import* the GitHub repo. The framework is detected automatically. Every push to `main` then deploys automatically.
3. **Database (Neon)**: in the Vercel project, open *Storage → Create → Neon (Postgres)* and connect it. Vercel adds `DATABASE_URL` for you. Tables are created automatically on first use.
4. **Environment variables**: in *Settings → Environment Variables*, add `AUTH_SECRET`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` and `SUPERADMIN_NAME` (see [`.env.example`](.env.example)). Redeploy, sign in at `/admin`, and change the password under **My Account**. Then create accounts for the rest of the team under **Admin Team**.
5. **Uploads (Cloudflare R2)**: in Cloudflare open *R2 → Create bucket* (e.g. `pahad-media`), turn on public access (an `r2.dev` URL or a custom domain such as `media.yourdomain.org`), then *Manage R2 API Tokens → Create token* with *Object Read & Write* on that bucket. Add `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` and `R2_PUBLIC_URL` to Vercel and redeploy.
6. **Custom domain (Cloudflare DNS)**: in Vercel go to *Settings → Domains → Add* and enter your domain. In Cloudflare DNS, add the record Vercel shows (a `CNAME` to `cname.vercel-dns.com`), set to **DNS only** (grey cloud) so Vercel can issue the certificate. Then set `NEXT_PUBLIC_SITE_URL` to the new address.

> Without a database, a Vercel deployment can't keep data: its temporary storage resets. Connect Neon before using the admin panel online.

---

## Project map

```
src/app/(site)/          public pages
src/app/admin/           sign-in, admin panel pages and server actions (actions.ts)
src/app/actions/         public form handlers (membership, contact)
src/components/site/     header, footer, cards, forms, gallery
src/components/admin/    admin navigation, forms, content editor
src/lib/content.ts       institutional text (values, work areas, governance…)
src/lib/site.ts          name, contact, social links, navigation
src/lib/permissions.ts   the three access levels
src/lib/db/              Postgres / local file database, schema, seed data
src/lib/auth/            password hashing and signed session cookies
src/lib/storage.ts       Cloudflare R2 / local uploads
```

Brand colours come from the official emblem (Mountain Teal `#164D58`, Sunset Coral `#F99167`, Mountain Cream `#FBD1B8`, Sage `#5B8E89`) and are defined in [`src/app/globals.css`](src/app/globals.css), with contrast checked against WCAG AA.
