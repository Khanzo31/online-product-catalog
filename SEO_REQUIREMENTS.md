<!-- SEO_REQUIREMENTS.md -->
# SEO & Technical Health Requirements

This document outlines the technical, local, and structured-data SEO architecture implemented for AlpialCanada (`https://www.alpialcanada.com`), focused on Ottawa diecast model cars, antiques, vintage toys, and collectibles.

## 1. Crawlability & Indexing Foundation

- **`robots.txt` (`frontend/public/robots.txt`):** Allows full access to `/` (including `/_next/` JS/CSS and `/favicon.ico` so Googlebot renders pages and displays the site icon), disallows `/dashboard` and `/api/`, and references `https://www.alpialcanada.com/sitemap.xml`.
- **Unified Paginated Sitemap (`frontend/src/app/sitemap.ts`):** Paginates through Strapi's 100-item pages to include **all** published products (canonical `/products/<slug>--<documentId>` URLs), all `/collections/[category]` landing pages, `/`, `/search`, and any CMS pages. Excludes `/favorites` and `/dashboard`.
- **Per-Route Canonicals & Index Hygiene:**
  - `RootLayout` sets only `metadataBase` (never a global canonical). Every indexable route declares its own explicit canonical URL.
  - `/favorites` (`noindex, follow`) and `/dashboard` (`noindex, nofollow`) are kept out of search indexes.
  - Dynamic `/search` query/filter combinations (`?q=`, `?type=`, `?minPrice=`, `?maxPrice=`, `?sort=`) output `noindex, follow` with canonical `/search` to prevent crawl-budget bloat, while clean paginated pages (`/search?page=2`) remain indexable.

## 2. Site Architecture & Keyword Strategy

- **Dedicated SSR Category Landing Pages (`/collections/[category]`):** Pre-rendered SSR pages for every Strapi `Product Type` (`Diecast`, `Antiques`, `Collectibles`, `Cultural`, `Other`) with Ottawa-tailored headings, descriptions, sort links, real `<a href>` pagination, and sitewide links in the Header dropdown, Homepage, Search sidebar, Breadcrumbs, and Footer.
- **Crawlable SSR Catalog (`/search`):** Server-renders initial products and `<a href>` pagination links so Googlebot discovers the entire catalog without client-side JS bailouts, while `SearchClient` provides live debounced keyword, category, price-range, and sort filtering.
- **SEO-Friendly Product URLs (`/products/[slug]`):** Uses `<name-slug>--<documentId>` format (zero Strapi migrations needed). Legacy `/products/<documentId>` links or renamed items automatically `308 permanentRedirect` to the canonical slug.
- **Removed/Sold Item Handling (`frontend/src/app/products/[slug]/not-found.tsx`):** Returns an authentic HTTP `404` (avoiding Google Search Console "Soft 404" warnings) while displaying live available items and category links to keep visitors engaged.

## 3. Structured Data (Server-Rendered JSON-LD)

- **Global (`layout.tsx`):** `@graph` combining `WebSite` (with `SearchAction`) and Ottawa `Store` (`LocalBusiness` with `PostalAddress`, `areaServed: Ottawa`, telephone, `CAD`, logo, and image).
- **Catalog & Categories (`/search`, `/collections/[category]`):** `BreadcrumbList` + `CollectionPage` + `ItemList` using canonical product URLs.
- **Product Detail (`/products/[slug]/page.tsx`):** Server-rendered `BreadcrumbList` (including category link) + `Product` + `Offer` (`CAD`, `InStock`, `UsedCondition`, `DeliveryModePickUp` matching real Ottawa local pickup, all product image URLs, `seller`, and server-fetched `isSimilarTo` related products).

## 4. Social Sharing, Performance & Conversion Tracking

- **Dynamic OpenGraph Images:** `frontend/src/app/products/[slug]/opengraph-image.tsx` renders branded 1200×630 PNG cards per listing; non-product pages share optimized `/og-default.jpg` (<200 KB).
- **Asset & Rendering Speed:** Homepage collages converted to lightweight `.webp`, `site.webmanifest` configured with valid 192×192 and 512×512 Android icons, and `RootLayout` freed from dynamic `cookies()` calls for full Edge/ISR caching.
- **GA4 Key Events (`frontend/src/lib/analytics.ts`):** Tracks `view_item`, `generate_lead` (email inquiry, phone call, SMS text), `add_to_wishlist`, and `search` once cookie consent is accepted.