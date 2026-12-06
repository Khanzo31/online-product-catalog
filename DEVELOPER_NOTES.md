<!-- DEVELOPER_NOTES.md -->
# Developer Notes & Technical Architecture

This document is the technical guide for the AlpialCanada Online Product Catalog (Ottawa, Canada).

## Critical Project Configuration

1. **Strapi API Token Permissions (CRITICAL)**
   - `STRAPI_API_TOKEN` in `frontend/.env.local` and Vercel must have **Full Access** (required for `DELETE /api/products/:id`, server-side inquiry creation `POST /api/inquiries`, dashboard stats, and `GET /api/products/top-viewed`).
   - Public Strapi `Inquiry.create` permission should be **disabled** once deployed, because inquiries are proxied securely through Next.js (`POST /api/inquiries`).

2. **Next.js Image Optimization & Security Headers (`frontend/next.config.ts`)**
   - `unoptimized: process.env.NODE_ENV === "development"` prevents SSRF errors against `127.0.0.1:1337` in local dev while keeping AVIF/WebP optimization enabled in production (`res.cloudinary.com`).
   - Standard security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) are configured globally.
   - Public collage assets in `frontend/public/` are optimized `.webp` files; `frontend/scripts/optimize-assets.mjs` can regenerate optimized collages, `og-default.jpg`, and Android manifest icons via `sharp`.

3. **Admin Auth & Edge/ISR Caching Architecture**
   - **Signed Sessions (`frontend/src/lib/adminAuth.ts`):** Admin login issues an HMAC-SHA256 signed `alpial_admin_session` cookie (`httpOnly`, `sameSite: "lax"`, `secure` in prod, 24h server-enforced TTL) verified with SHA-256 + `crypto.timingSafeEqual`. Plaintext passwords are never stored in cookies.
   - **Brute-Force Throttling (`frontend/src/app/dashboard/actions.ts`):** Limits failed logins to 5 attempts per IP per 15-minute window.
   - **Static/ISR Preservation:** `RootLayout` does **not** call `cookies()`. Instead, `AdminProvider` (`frontend/src/app/context/AdminContext.tsx`) checks `GET /api/admin/session` client-side so public pages (`/`, `/collections/*`, `/products/*`, `/sitemap.xml`) remain CDN/ISR-cacheable.
   - **Cache Revalidation (`frontend/src/app/actions/admin.ts`):** `deleteProduct` re-verifies the signed session cookie on the server, deletes the item in Strapi, and calls `revalidatePath` across `/`, `/search`, `/collections/[category]`, `/products/[slug]`, `/sitemap.xml`, and `/dashboard`.

4. **Server-Side Inquiry Proxy & Email Lifecycles**
   - `ProductInquiryForm` posts to `POST /api/inquiries` (`frontend/src/app/api/inquiries/route.ts`), which validates fields, enforces a server-side honeypot and per-IP rate limit (5 inquiries / 15 min), and forwards authenticated requests to Strapi.
   - `Inquiry` has `draftAndPublish: false` (`backend/my-strapi-project/src/api/inquiry/content-types/inquiry/schema.json`) to prevent duplicate rows/emails.
   - `lifecycles.ts` uses Strapi v5 `strapi.documents(...)`, escapes all user HTML, and sends separate Admin notification (with `replyTo`) and Customer confirmation emails via Resend (no BCC admin-note leak).

5. **View Tracking & Private Analytics**
   - `POST /api/products/:id/increment-view` (`backend/my-strapi-project/src/api/product/controllers/product.ts`) accepts Strapi v5 `documentId` (or legacy numeric `id`), applies a 60s per-IP cooldown, syncs draft & published rows, and preserves `updatedAt`.
   - `GET /api/products/top-viewed` is token-authenticated so `ViewCount` remains `"private": true` on public endpoints while powering the Admin Dashboard leaderboard.

6. **Tailwind CSS v4, TypeScript & ESLint 9**
   - `frontend/src/app/globals.css` configures Tailwind v4 via `@import "tailwindcss";`, `@plugin "@tailwindcss/typography";`, and `@theme inline` mapping `--font-inter` and `--font-lora`. Legacy `tailwind.config.js` was removed.
   - `frontend/src/types/css.d.ts` declares `*.css` side-effect imports for TypeScript 5.6+, and `.vscode/css_data.json` + `.vscode/settings.json` register Tailwind v4 at-rules for VS Code.
   - `frontend/eslint.config.mjs` uses Next.js 16 native flat config (`npm run lint` runs `eslint .`).
   - `localStorage`-backed client state (`FavoritesContext`, `RecentlyViewed`, `CookieConsentBanner`) uses React 19's `useSyncExternalStore` to prevent hydration races and satisfy `react-hooks/set-state-in-effect`.

7. **Shared Frontend Modules**
   - `frontend/src/types/index.ts` — Centralized Strapi v5 TypeScript interfaces.
   - `frontend/src/lib/seo.ts` — Site metadata constants, slug helpers (`buildProductSlug`, `extractDocumentId`, `getProductPath`, `getCategoryPath`), CAD price formatting, and Markdown stripping.
   - `frontend/src/lib/strapi.ts` — Centralized server-side Strapi v5 fetchers with ISR caching and pagination.
   - `frontend/src/lib/analytics.ts` — Consent-safe GA4 event helpers (`view_item`, `generate_lead`, `add_to_wishlist`, `search`).