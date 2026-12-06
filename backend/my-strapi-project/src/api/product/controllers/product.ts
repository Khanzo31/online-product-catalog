// backend/my-strapi-project/src/api/product/controllers/product.ts
import { factories } from "@strapi/strapi";

const VIEW_COOLDOWN_MS = 60 * 1000; // 1 counted view per IP + product per minute
const MAX_TRACKED_KEYS = 5000;
const recentViews = new Map<string, number>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const lastSeen = recentViews.get(key);

  if (lastSeen && now - lastSeen < VIEW_COOLDOWN_MS) {
    return true;
  }

  if (recentViews.size >= MAX_TRACKED_KEYS) {
    for (const [existingKey, timestamp] of recentViews.entries()) {
      if (now - timestamp >= VIEW_COOLDOWN_MS) {
        recentViews.delete(existingKey);
      }
    }
    if (recentViews.size >= MAX_TRACKED_KEYS) {
      const oldestKey = recentViews.keys().next().value;
      if (oldestKey) {
        recentViews.delete(oldestKey);
      }
    }
  }

  recentViews.set(key, now);
  return false;
}

export default factories.createCoreController(
  "api::product.product",
  ({ strapi }) => ({
    /**
     * Authenticated admin endpoint returning the most-viewed published products
     * and total view count while keeping `ViewCount` private on public endpoints.
     */
    async topViewed(ctx) {
      try {
        const requestedLimit = Number.parseInt(
          String(ctx.query?.limit || "6"),
          10,
        );
        const limit = Number.isFinite(requestedLimit)
          ? Math.min(20, Math.max(1, requestedLimit))
          : 6;

        const query = strapi.db.query("api::product.product");

        const [topItems, allCounts] = await Promise.all([
          query.findMany({
            where: {
              publishedAt: { $notNull: true },
              ViewCount: { $gt: 0 },
            },
            orderBy: { ViewCount: "desc" },
            limit,
            select: ["id", "documentId", "Name", "Price", "ViewCount"],
          }),
          query.findMany({
            where: {
              publishedAt: { $notNull: true },
              ViewCount: { $gt: 0 },
            },
            select: ["ViewCount"],
          }),
        ]);

        const totalViews = allCounts.reduce(
          (sum, row) => sum + (Number(row.ViewCount) || 0),
          0,
        );

        return ctx.send({
          data: {
            totalViews,
            items: topItems.map((item) => ({
              id: item.id,
              documentId: item.documentId,
              Name: item.Name || "Untitled Product",
              Price: Number(item.Price) || 0,
              ViewCount: Number(item.ViewCount) || 0,
            })),
          },
        });
      } catch (err) {
        strapi.log.error("Error in topViewed controller:", err);
        return ctx.internalServerError(
          "An error occurred while fetching view analytics.",
        );
      }
    },

    /**
     * Increment a product's private ViewCount without altering `updatedAt`.
     * Supports both Strapi v5 `documentId` and legacy numeric `id`.
     */
    async incrementView(ctx) {
      try {
        const rawId = ctx.params?.id;
        if (!rawId || typeof rawId !== "string" || rawId.length > 64) {
          return ctx.badRequest("Invalid product identifier.");
        }

        const isNumericId = /^\d+$/.test(rawId);
        const query = strapi.db.query("api::product.product");

        const product = isNumericId
          ? await query.findOne({
              where: { id: Number(rawId) },
              select: ["id", "documentId", "ViewCount", "updatedAt"],
            })
          : (await query.findOne({
              where: { documentId: rawId, publishedAt: { $notNull: true } },
              select: ["id", "documentId", "ViewCount", "updatedAt"],
            })) ||
            (await query.findOne({
              where: { documentId: rawId },
              select: ["id", "documentId", "ViewCount", "updatedAt"],
            }));

        if (!product) {
          return ctx.notFound("Product not found.");
        }

        const forwardedFor = ctx.request.headers["x-forwarded-for"];
        const clientIp =
          (Array.isArray(forwardedFor)
            ? forwardedFor[0]
            : forwardedFor?.split(",")[0]?.trim()) ||
          ctx.request.ip ||
          "unknown";

        const rateKey = `${clientIp}:${product.documentId || product.id}`;
        if (isRateLimited(rateKey)) {
          return ctx.send({ incremented: false });
        }

        const nextViewCount = (Number(product.ViewCount) || 0) + 1;

        await query.updateMany({
          where: product.documentId
            ? { documentId: product.documentId }
            : { id: product.id },
          data: {
            ViewCount: nextViewCount,
            updatedAt: product.updatedAt,
          },
        });

        return ctx.send({ incremented: true });
      } catch (err) {
        strapi.log.error("Error in incrementView controller:", err);
        return ctx.internalServerError(
          "An error occurred while incrementing the view count.",
        );
      }
    },
  }),
);