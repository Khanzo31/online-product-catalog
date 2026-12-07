<!-- NEXT_STEPS.md -->
# Project: AlpialCanada Online Product Catalog — Post-Launch & Future Roadmap

All 4 phases of the SEO, performance, security, backend, and UX overhaul have been implemented and deployed to `main`.

## 1. Immediate Post-Deploy Actions (Complete Once Live)

1. **Verify Live Deployments (Render + Vercel):**
   - Confirm `https://www.alpialcanada.com/robots.txt` allows `/_next/` and lists `Sitemap: https://www.alpialcanada.com/sitemap.xml`.
   - Confirm `https://www.alpialcanada.com/sitemap.xml` includes all ~161+ `/products/<slug>--<documentId>` URLs and all `/collections/*` URLs.
   - Submit 1 live test inquiry and verify it appears in `/dashboard` and delivers both Admin and Customer confirmation emails.
2. **Lock Down Production Strapi Public Inquiry Permission:**
   - In Production Strapi Admin (`https://my-strapi-backend-l5qf.onrender.com/admin`):
     **Settings → Users & Permissions Plugin → Roles → Public → Inquiry → uncheck `create` → Save.**
   - *(Keep `find` / `findOne` unchanged for public `Product`, `Product Type`, and `Page`.)*
3. **Google Search Console Refresh:**
   - **Sitemaps:** Submit `https://www.alpialcanada.com/sitemap.xml` (remove any legacy `/products/sitemap.xml` entry if present).
   - **URL Inspection:** Request indexing on `/`, `/collections/diecast`, and `/search`.
4. **Google Analytics 4 Key Event:**
   - In GA4 (**Admin → Events**), mark `generate_lead` as a **Key Event** once the first inquiry/call/SMS event registers.

## 2. High-ROI Off-Site Growth (No Code Required)

- **Google Business Profile (Free):** Create a **Service-Area Business** profile for *AlpialCanada* serving Ottawa, ON (keeps home street address private) linking to `https://www.alpialcanada.com`.
- **Kijiji & Facebook Marketplace Cross-Promotion:** Add `https://www.alpialcanada.com/collections/diecast` (or `/search`) to every listing description and buyer reply.

## 3. Optional Future Enhancements

- **Privacy-Friendly Cookieless Analytics (Vercel Web Analytics or GA Consent Mode v2):** Because GA4 currently waits for cookie-banner acceptance, many real visits go uncounted. Enabling Vercel Web Analytics (cookieless, free tier) gives accurate baseline traffic metrics alongside GA4.
- **Dependency Maintenance:** Align `next` (`16.0.7`) with `@next/third-parties` (`16.2.10`) and update Strapi/Next patches periodically.
- **Automated Visual Alt-Text Backfill Script:** Optional one-off script using a Vision API (e.g., Gemini) + `STRAPI_API_TOKEN` to populate `alternativeText` in Strapi's Media Library for all existing product images.
- **Distributed Rate Limiting / Turnstile (Only If Spam Scales):** Replace in-memory IP throttling on `/api/inquiries` and `/dashboard` login with Upstash Redis or Cloudflare Turnstile if high-volume bot traffic ever appears.
- **Social / Marketplace `sameAs` Links:** If the owner maintains a permanent public Facebook Page or Kijiji Seller Profile URL, add it to the `Store` JSON-LD `sameAs` array in `frontend/src/app/layout.tsx` and the Footer.