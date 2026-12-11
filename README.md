# CollegeSach

**Discover · Compare · Verify · Decide**

CollegeSach is an independent, student-first college discovery and admission decision platform in India. It helps students and families evaluate whether a college is worth joining using transparent total costs (tuition + hostel + mess + extra charges), honest placement outcomes (median vs. highest CTC with denominator notes), and verified official sources.

> **Preview Build Notice:** Sample entries prefixed with `[Sample]` are displayed for layout and workflow testing. No real college fees or placement claims are fabricated.

---

## Current MVP Routes

- `/` — Homepage with search bar, quick course/region filter links, and the 3-card Reality Check overview.
- `/colleges` — Interactive college directory with search, course, region, max annual cost, and sort filters.
- `/colleges/[slug]` — Individual college profile & 4-section **College Reality Check** (cost breakdown, placement transparency, scholarships & eligibility, verified sources) plus a consent-first admission enquiry form.
- `/compare` — Side-by-side comparison for up to 3 colleges with shared course alignment and neutral lowest-cost highlights.
- `/calculator` — Interactive Year-1 and full-degree total fee calculator with hostel/mess vs. day-scholar PG mode, transport toggle, and tuition waiver estimator.
- `/admin` — Passcode-locked preview admin desk (`localStorage`-backed) for adding/editing/deleting colleges, exporting JSON, and reviewing/exporting student enquiries as CSV. *(Excluded from search indexing via `robots.ts` and `noindex` metadata.)*
- `/privacy` — Data verification standard, editorial independence policy, and student enquiry privacy notice.

---

## Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
   *(On Windows PowerShell with restricted script execution policies, use `npm.cmd install`.)*

2. **Configure environment variables (optional):**
   Copy `.env.example` to `.env.local` and set your own admin passcode:
   ```bash
   cp .env.example .env.local
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Typecheck & production build:**
   ```bash
   npm run typecheck
   npm run build
   ```

---

## Admin Passcode (`NEXT_PUBLIC_ADMIN_PASSCODE`)

- `/admin` uses a lightweight client-side preview passcode lock checked against `process.env.NEXT_PUBLIC_ADMIN_PASSCODE` (falling back to `"collegesach2026"` only when the env var is unset in local preview).
- Once unlocked, the session state is kept in `sessionStorage` until you click **Sign Out** or close the tab.
- Before deploying to Vercel, set `NEXT_PUBLIC_ADMIN_PASSCODE` in **Project Settings → Environment Variables** to a strong custom passcode (never commit `.env.local`).
- Admin edits and submitted enquiries in this MVP persist in browser `localStorage` (`collegesach_colleges_v1` and `collegesach_enquiries`); use **Export JSON** / **Export Enquiries CSV** in `/admin` to back up data.
