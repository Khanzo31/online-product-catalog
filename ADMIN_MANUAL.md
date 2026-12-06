<!-- ADMIN_MANUAL.md -->
# Admin Manual: "God Mode" & Dashboard

This guide explains how to manage the AlpialCanada website and catalog.

## 1. Accessing the Dashboard

1. Navigate to `/dashboard` (e.g., `https://www.alpialcanada.com/dashboard`).
2. Enter your **Admin Password**. *(Note: 5 consecutive failed attempts trigger a 15-minute lockout for security.)*
3. Once signed in, the **Overview Panel** displays:
   - **Total Inventory** & **Total Inquiries**
   - **Product Views** (cumulative listing views)
   - **Most Viewed Listings** leaderboard (showing which items attract the most attention)
   - **Recent Inquiries** with direct product links and one-click email **Reply** buttons

## 2. "God Mode" (Frontend Admin Tools)

While signed in, a **Red Admin Toolbar** appears at the top of public pages with quick links to **Go to Dashboard** and **Log Out**.

On any product page, two floating action buttons appear in the **bottom-right corner**:
1. **Blue Pencil Icon (Edit):** Opens that exact product entry directly in the **Strapi Admin Panel** (you must be signed into Strapi).
2. **Red Trash Icon (Delete):** Prompts for confirmation, permanently deletes the item from Strapi, immediately refreshes cached catalog/sitemap pages, and redirects you to the Dashboard. Any visitor clicking an old link to that deleted item will see a helpful *"This Item Is No Longer Available"* page with live available listings.

## 3. Handling Inquiries

- New inquiries trigger an instant email to the owner (with `Reply-To` set to the customer) and a clean confirmation email to the customer.
- Visitors can also call or text **613-302-0549** directly from any product page to arrange local pickup in Ottawa.

## 4. Cross-Promoting With Kijiji & Facebook Marketplace

To get maximum value out of your website alongside Kijiji and Facebook Marketplace, include direct collection links in your ads and replies:
- Full Catalog: `https://www.alpialcanada.com/search`
- Diecast Cars: `https://www.alpialcanada.com/collections/diecast`
- Antiques: `https://www.alpialcanada.com/collections/antiques`
- Collectibles: `https://www.alpialcanada.com/collections/collectibles`