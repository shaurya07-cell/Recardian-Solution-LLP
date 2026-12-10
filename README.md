# Recardian Solutions LLP — Multi-Page Website & Admin Dashboard

A full-stack, mobile-first multi-page website and admin dashboard for **Recardian Solutions LLP** (IT services and banking support services, Rohini, Delhi).

## Folder Structure

- `package.json` — Root orchestration (`dev`, `build`, `start`, `seed:admin`, `seed:demo`, `install:all`)
- `frontend/` — React + Vite + React Router public multi-page site, build-time SSG prerendering, self-hosted fonts (`Bricolage Grotesque` & `Instrument Sans`), responsive WebP photography, and lazy-loaded `/admin/*` dashboard
- `backend/` — Node + Express + SQLite (`better-sqlite3`) REST API, `httpOnly` JWT cookie auth, `zod` validation, `helmet`, rate limiting, `multer` + `sharp` image uploads, and optional `nodemailer` SMTP alerts

---

## 1. How to Run Locally

### Install dependencies (from a clean clone)
```bash
npm install
npm --prefix frontend install
npm --prefix backend install
```

### Configure environment variables
Copy the example env files:
- `backend/.env.example` -> `backend/.env`
- `frontend/.env.example` -> `frontend/.env` (optional in local dev; Vite already proxies `/api` and `/uploads` to `http://localhost:4000`)

### Create the first admin user
Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (min 8 chars), and `ADMIN_NAME` in `backend/.env`, then run:
```bash
npm run seed:admin
```
*(Optional)* To insert clearly labelled `[DEMO]` enquiry/consultation rows for testing:
```bash
npm run seed:demo
```

### Start frontend + backend together
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

### Start public site alone (without backend)
```bash
cd frontend
npm run dev
```
The public site renders immediately using bundled `frontend/src/data/content.json`. Enquiry and consultation forms show a direct `mailto:` and `tel:` fallback if the backend API is unreachable.

---

## 2. Environment Variables

### `backend/.env` (see `backend/.env.example`)
- `PORT` — API port (default `4000`)
- `NODE_ENV` — `development` or `production`
- `CORS_ORIGIN` — Comma-separated allowed frontend origins (default `http://localhost:5173`)
- `DB_PATH` — SQLite file path (default `./data/recardian.db`)
- `JWT_SECRET` — Long random string for signing admin JWT cookies
- `JWT_EXPIRES_IN` — Session duration (default `12h`)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — Used by `npm run seed:admin`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `NOTIFY_EMAIL` — Optional Hostinger SMTP settings (`smtp.hostinger.com`, port `465`, SSL). If omitted, enquiries and consultation requests are still saved in SQLite and visible in `/admin`.
- `GEMINI_API_KEY`, `GEMINI_MODEL` — Optional server-side Google Gemini API key (default `gemini-2.5-flash`) for the **Reca** AI assistant (`POST /api/chat`). If omitted, the widget falls back to direct contact links.

### `frontend/.env` (see `frontend/.env.example`)
- `VITE_API_URL` — Leave empty in local dev (Vite proxies `/api` to `:4000`); set to your backend origin in split-host production.
- `VITE_DISABLE_ADMIN` — Set to `true` when deploying static frontend-only without a backend host.
- `VITE_WEB3FORMS_ACCESS_KEY` — Optional public Web3Forms access key for instant form email delivery (can also be configured directly in `/admin/settings`).

---

## 3. Editing Content, Hero Slides & Layout Tokens

- **In code (`frontend/src/data/content.json`):** Single bundled source of truth for default text, hero slides (`hero.slides`), services, FAQs, sample post, legal draft templates, and per-page SEO metadata.
  - To change hero slides, edit `hero.slides` (`tabLabel`, `heading`, `description`, `imageKey`) in `frontend/src/data/content.json` (or via `/admin/content` -> `Home Hero`).
- **In the Admin Dashboard (`/admin`):** Sign in to edit Home, About, Who We Are, How We Work, Contact details, CTA Band, Footer disclaimer, Legal draft pages, per-page SEO, Services, FAQs, Resources articles, Media Library, and Company Settings (including limited theme token overrides).
- **Fluid Container & Design Tokens (`frontend/src/styles/tokens.css`):**
  - `--gutter: clamp(16px, 4vw, 80px)` and `--container: min(100% - (var(--gutter) * 2), 1760px)` scale content cleanly up to `1760px`, while section backgrounds, photo bands, hero, CTA band, and footer span `100vw` edge-to-edge.
  - `--section-pad: clamp(64px, 7vw, 144px)`, fluid `clamp()` typography, and shared motion timing (`--ease: cubic-bezier(0.22, 0.61, 0.36, 1)`, durations `150ms / 250ms / 450ms`, hero `900ms`).
  - Light theme (`#FFFFFF`, `#F3FAF6`, `#E6F4EC`, `#CFE9DA`, `#1F6B4A`, `#0F3D2E`, `#14272A`, `#B8862B`) and refined deep-green dark theme (`[data-theme="dark"]`).

---

## 4. Swapping Photos & Stock Photo Credits

- Static photos live in `frontend/public/photos/` (480w, 800w, 1200w WebP) and are mapped in `frontend/src/data/images.json`.
- You can replace files in `frontend/public/photos/` or upload new images directly via **Media Library (`/admin/media`)** (auto-converted to WebP via `sharp`, max 5 MB, alt text required).
- Code comments mark stock photos with `STOCK PHOTO - replace with real company photos`. Do not present stock photography as Recardian Solutions LLP's actual team, office, or clients.

| Key | Photographer | Licence | Source |
| :--- | :--- | :--- | :--- |
| `hero-team` | Jud Mackrill | Unsplash License | [Unsplash](https://unsplash.com/photos/four-coworkers-smiling-around-laptop-at-table-Of_m3hMsoAA) |
| `hero-team-wide` | Vitaly Gariev | Unsplash License | [Unsplash](https://unsplash.com/photos/two-colleagues-collaborating-on-a-laptop-in-an-office-1zHJk06hAqw) |
| `hero-consultation` / `hero-consultation-wide` | Md Ishak Rahman | Unsplash License | [Unsplash](https://unsplash.com/photos/two-smiling-men-discussing-documents-at-an-office-desk-4Rvy2Nz6RyE) |
| `hero-documents` | Olena Kholina | Unsplash License | [Unsplash](https://unsplash.com/photos/two-people-reviewing-documents-at-a-table-MhqUBTxQ3Hw) |
| `hero-documents-wide` | Vitaly Gariev | Unsplash License | [Unsplash](https://unsplash.com/photos/four-professionals-in-a-business-meeting-around-a-table-_BHlEskTT4c) |
| `collage-laptop` | Tyler Franta | Unsplash License | [Unsplash](https://unsplash.com/photos/person-using-laptop-on-white-wooden-table-iusJ25iYu1c) |
| `collage-notes` | Vadim Bozhko | Unsplash License | [Unsplash](https://unsplash.com/photos/person-writing-in-notebook-at-desk-lbO1iCnbTW0) |
| `about-office` | Alesia Kazantceva | Unsplash License | [Unsplash](https://unsplash.com/photos/closeup-photo-of-silver-imac-XLm6-fPwK5Q) |
| `who-collab` | Vitaly Gariev | Unsplash License | [Unsplash](https://unsplash.com/photos/two-colleagues-collaborating-on-a-laptop-in-an-office-1zHJk06hAqw) |
| `service-it-dev` | Arnold Francisca | Unsplash License | [Unsplash](https://unsplash.com/photos/turned-on-macbook-pro-wit-programming-codes-display-f77Bh3inUpE) |
| `service-network` | Jordan Harrison | Unsplash License | [Unsplash](https://unsplash.com/photos/blue-utp-cord-40XgDxBfYXM) |
| `service-handshake` | Amina Atar | Unsplash License | [Unsplash](https://unsplash.com/photos/two-people-shaking-hands-over-a-piece-of-paper-4mEyvORkbN0) |
| `service-banking` | Gabrielle Henderson | Unsplash License | [Unsplash](https://unsplash.com/photos/woman-signing-on-white-printer-paper-beside-woman-about-to-touch-the-documents-HJckKnwCXxQ) |
| `resource-guide` | Daniil Komov | Unsplash License | [Unsplash](https://unsplash.com/photos/laptop-notebook-phone-and-mug-on-desk-5qk-I8wqBgs) |

---

## 5. Deployment

### Option A: Full-Stack (Frontend + Node Backend)
1. Run `npm run build` to compile `frontend/dist` and prerender all 26 public routes + `sitemap.xml`.
2. Host `backend/` on a Node-capable server (VPS / Hostinger Node / Render / Railway) with persistent storage for `backend/data/recardian.db` and `backend/uploads/`.
3. Set `NODE_ENV=production`, a strong `JWT_SECRET`, `CORS_ORIGIN=https://recardiansolutions.com`, and SMTP credentials in `backend/.env`. Run `npm run seed:admin` and `npm start`.

### Option B: ₹0 Free Hosting on Vercel (Static Site + Web3Forms + Gemini Chat Serverless)
1. In **Vercel -> Add New -> Project**, import the GitHub repo and set **Root Directory** to `frontend`.
2. Add environment variables in Vercel Project Settings:
   - `VITE_DISABLE_ADMIN=true`
   - `VITE_WEB3FORMS_ACCESS_KEY=your_web3forms_access_key`
   - `GEMINI_API_KEY=your_gemini_api_key` *(optional, enables the Reca AI assistant via `frontend/api/chat.js`)*
   - `GEMINI_MODEL=gemini-2.5-flash`
3. Deploy — `frontend/vercel.json` serves all 26 prerendered pages (`cleanUrls: true`), `sitemap.xml`, SPA fallbacks, and `/api/chat`. Enquiries go straight to your inbox via Web3Forms.

*(Or upload `frontend/dist/` directly to Hostinger `public_html` / Cloudflare Pages with `VITE_DISABLE_ADMIN=true`.)*

### Option C: ₹0 Split-Host on Render (Static Frontend + Node Backend + Hostinger Domain)
1. In **Render Dashboard (`https://dashboard.render.com`) -> `+ New` -> `Blueprint`**, connect `shaurya07-cell/Recardian-Solution-LLP` (grant repository access in Render's GitHub App permissions if needed).
2. `render.yaml` deploys both services automatically:
   - `recardian-backend` (Node Web Service, `plan: free`, `COOKIE_SAMESITE=none`, auto-seeded admin via `--if-empty`)
   - `recardian-frontend` (Static Site, `plan: free`, `VITE_API_URL` auto-linked to `recardian-backend`)
3. Fill in the prompted secrets (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GEMINI_API_KEY`, `VITE_WEB3FORMS_ACCESS_KEY`). If Render assigns a suffix URL to `recardian-frontend` before connecting your domain, add it to `CORS_ORIGIN` on `recardian-backend`.
4. To connect **`recardiansolutions.com`**: open `recardian-frontend` -> **Settings -> Custom Domains**, add `recardiansolutions.com` and `www.recardiansolutions.com`, and copy Render's `A` / `CNAME` records into Hostinger DNS *(leave MX/SPF/DKIM email records untouched)*.
   - *Note:* Render Free spins down after 15 minutes of inactivity (~30–50s wake-up) and uses an ephemeral filesystem (resets `recardian.db` and `uploads/` on redeploy/sleep unless a paid Render Disk is attached).

---

## 6. AI Assistant & Form Notifications

- **Reca AI Assistant:** Lazy-loaded client-side widget (`AssistantWidget.jsx`) featuring a 3D Three.js mascot (`RobotAvatar3D.jsx`) with a static 2D SVG fallback for `prefers-reduced-motion` or missing WebGL. Server-side `POST /api/chat` loads `backend/src/assistant/systemPrompt.txt` plus live SQLite CMS content and can be toggled on/off in `/admin/settings`.
- **Enquiry & Consultation Delivery:** Submissions always persist in SQLite (`/admin/enquiries` and `/admin/consultations`), and send notifications via **Web3Forms** (key set in `/admin/settings` or `frontend/.env`) and/or **SMTP** (`backend/.env`).

---

## 7. Owner Checklist Before Launch

- Set `GEMINI_API_KEY` in `backend/.env` (or disable **Enable AI assistant** in `/admin/settings`).
- Set your **Web3Forms Access Key** in `/admin/settings` (or configure Hostinger SMTP in `backend/.env`).
- Confirm WhatsApp Business usage on `https://wa.me/919968776694` (toggleable in `/admin/settings`).
- Replace stock photography (`STOCK PHOTO - replace with real company photos`) via `/admin/media` when real company photos are ready.
