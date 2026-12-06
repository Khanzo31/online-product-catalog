// frontend/src/app/dashboard/page.tsx
import Link from "next/link";
import { format } from "date-fns";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { formatCadPrice, getProductPath } from "@/lib/seo";
import { STRAPI_URL } from "@/lib/strapi";

interface Inquiry {
  id: number;
  CustomerName: string;
  CustomerEmail: string;
  Message: string;
  createdAt: string;
  product: {
    id: number;
    documentId: string;
    Name: string;
  } | null;
}

interface TopViewedProduct {
  id: number;
  documentId: string;
  Name: string;
  Price: number;
  ViewCount: number;
}

interface TopViewedResponse {
  totalViews: number;
  items: TopViewedProduct[];
}

interface StrapiResponse<T> {
  data: T[];
  meta: {
    pagination: {
      total: number;
    };
  };
}

interface RawInquiryItem {
  id: number;
  documentId: string;
  CustomerName: string;
  CustomerEmail: string;
  Message: string;
  createdAt: string;
  Product?: {
    id: number;
    documentId: string;
    Name: string;
  } | null;
}

function getAuthHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${process.env.STRAPI_API_TOKEN || ""}`,
  };
}

async function getStats() {
  const headers = getAuthHeaders();
  try {
    const [productsRes, inquiriesRes] = await Promise.all([
      fetch(`${STRAPI_URL}/api/products?pagination[pageSize]=1`, {
        cache: "no-store",
        headers,
      }),
      fetch(`${STRAPI_URL}/api/inquiries?pagination[pageSize]=1`, {
        cache: "no-store",
        headers,
      }),
    ]);

    if (!productsRes.ok || !inquiriesRes.ok) {
      throw new Error("Failed to fetch stats");
    }

    const productsData: StrapiResponse<unknown> = await productsRes.json();
    const inquiriesData: StrapiResponse<unknown> = await inquiriesRes.json();

    return {
      productCount: productsData.meta?.pagination?.total ?? 0,
      inquiryCount: inquiriesData.meta?.pagination?.total ?? 0,
    };
  } catch (error) {
    console.error("Error fetching stats:", error);
    return { productCount: 0, inquiryCount: 0 };
  }
}

async function getTopViewed(): Promise<TopViewedResponse> {
  const headers = getAuthHeaders();
  try {
    const res = await fetch(`${STRAPI_URL}/api/products/top-viewed?limit=6`, {
      cache: "no-store",
      headers,
    });

    if (!res.ok) {
      return { totalViews: 0, items: [] };
    }

    const payload: { data?: TopViewedResponse } = await res.json();
    return {
      totalViews: payload.data?.totalViews ?? 0,
      items: payload.data?.items ?? [],
    };
  } catch (error) {
    console.error("Error fetching top viewed products:", error);
    return { totalViews: 0, items: [] };
  }
}

async function getRecentInquiries(): Promise<Inquiry[]> {
  const headers = getAuthHeaders();
  try {
    const response = await fetch(
      `${STRAPI_URL}/api/inquiries?sort=createdAt:desc&pagination[limit]=15&populate=Product`,
      { cache: "no-store", headers },
    );

    if (!response.ok) {
      throw new Error("Failed to fetch recent inquiries");
    }

    const responseData = await response.json();

    return (responseData.data || []).map((item: RawInquiryItem) => ({
      id: item.id,
      CustomerName: item.CustomerName,
      CustomerEmail: item.CustomerEmail,
      Message: item.Message,
      createdAt: item.createdAt,
      product: item.Product?.documentId
        ? {
            id: item.Product.id,
            documentId: item.Product.documentId,
            Name: item.Product.Name || "Untitled Product",
          }
        : null,
    }));
  } catch (error) {
    console.error("Error fetching recent inquiries:", error);
    return [];
  }
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-sm border border-stone-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow flex items-center gap-5">
      <div className="p-3 bg-stone-100 dark:bg-gray-700 rounded-full text-amber-700 dark:text-amber-500">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 uppercase tracking-wide">
          {title}
        </h3>
        <p className="mt-1 text-3xl font-serif font-bold text-gray-900 dark:text-white">
          {value.toLocaleString("en-CA")}
        </p>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  if (!(await isAdminAuthenticated())) {
    return null;
  }

  const [stats, topViewed, recentInquiries] = await Promise.all([
    getStats(),
    getTopViewed(),
    getRecentInquiries(),
  ]);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h2 className="text-3xl font-serif font-bold tracking-tight text-gray-900 dark:text-white">
          Overview
        </h2>
        <p className="text-stone-500 dark:text-stone-400 mt-2">
          Welcome back. Here is what&apos;s happening with your collection.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-12">
        <StatCard
          title="Total Inventory"
          value={stats.productCount}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
          }
        />

        <StatCard
          title="Total Inquiries"
          value={stats.inquiryCount}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          }
        />

        <StatCard
          title="Product Views"
          value={topViewed.totalViews}
          icon={
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
              />
            </svg>
          }
        />

        <div className="bg-red-900 text-white p-6 rounded-sm border border-red-800 shadow-md flex flex-col justify-center items-start">
          <h3 className="font-serif font-bold text-xl mb-1.5">
            Manage Content
          </h3>
          <p className="text-red-100 text-sm mb-4">
            Add or edit listings in Strapi.
          </p>
          <a
            href={`${STRAPI_URL}/admin`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white text-red-900 px-4 py-2 rounded-sm text-sm font-bold hover:bg-red-50 transition-colors"
          >
            Open Admin Panel →
          </a>
        </div>
      </div>

      {/* Main Content Split: Recent Inquiries + Most Viewed */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Recent Inquiries (2/3 width) */}
        <section className="lg:col-span-2">
          <h3 className="text-xl font-serif font-semibold text-gray-900 dark:text-white mb-6 pb-2 border-b border-stone-200 dark:border-gray-700">
            Recent Inquiries
          </h3>

          <div className="space-y-4">
            {recentInquiries.length > 0 ? (
              recentInquiries.map((inquiry) => {
                const productName =
                  inquiry.product?.Name || "Removed / Unknown Item";
                return (
                  <div
                    key={inquiry.id}
                    className="bg-white dark:bg-gray-800 border border-stone-200 dark:border-gray-700 p-6 rounded-sm shadow-sm hover:border-amber-500 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className="font-bold text-gray-900 dark:text-white">
                            {inquiry.CustomerName}
                          </span>
                          <a
                            href={`mailto:${inquiry.CustomerEmail}`}
                            className="text-sm text-stone-500 hover:text-amber-600 transition-colors"
                          >
                            &lt;{inquiry.CustomerEmail}&gt;
                          </a>
                        </div>

                        <div className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed mb-3 bg-stone-50 dark:bg-gray-900 p-3 rounded-sm border border-stone-100 dark:border-gray-700 italic whitespace-pre-line">
                          &quot;{inquiry.Message}&quot;
                        </div>

                        <div className="text-sm">
                          <span className="text-stone-400">Regarding: </span>
                          {inquiry.product ? (
                            <Link
                              href={getProductPath(inquiry.product)}
                              className="font-medium text-amber-700 hover:underline dark:text-amber-500"
                            >
                              {productName}
                            </Link>
                          ) : (
                            <span className="text-stone-500 italic">
                              {productName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 min-w-[120px]">
                        <span className="text-xs font-medium text-stone-400 uppercase tracking-wider bg-stone-100 dark:bg-gray-700 px-2 py-1 rounded-sm">
                          {format(new Date(inquiry.createdAt), "MMM dd, yyyy")}
                        </span>
                        <a
                          href={`mailto:${inquiry.CustomerEmail}?subject=${encodeURIComponent(
                            `Re: Inquiry about ${productName}`,
                          )}`}
                          className="text-sm font-bold text-red-900 dark:text-red-400 hover:text-red-700 flex items-center gap-1 mt-2"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                            />
                          </svg>
                          Reply
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-12 text-center border-2 border-dashed border-stone-200 dark:border-gray-700 rounded-sm">
                <p className="text-stone-500 dark:text-stone-400">
                  No inquiries found yet.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Most Viewed Listings (1/3 width) */}
        <aside className="lg:col-span-1">
          <h3 className="text-xl font-serif font-semibold text-gray-900 dark:text-white mb-6 pb-2 border-b border-stone-200 dark:border-gray-700">
            Most Viewed Listings
          </h3>

          {topViewed.items.length > 0 ? (
            <div className="bg-white dark:bg-gray-800 border border-stone-200 dark:border-gray-700 rounded-sm divide-y divide-stone-100 dark:divide-gray-700 shadow-sm">
              {topViewed.items.map((item, index) => (
                <div
                  key={item.documentId}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-stone-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-500">
                        #{index + 1}
                      </span>
                      <Link
                        href={getProductPath(item)}
                        className="font-serif text-sm font-semibold text-gray-900 dark:text-gray-100 hover:text-amber-700 dark:hover:text-amber-400 truncate capitalize"
                      >
                        {item.Name}
                      </Link>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      {formatCadPrice(item.Price)}
                    </p>
                  </div>
                  <span className="flex-shrink-0 inline-flex items-center px-2.5 py-1 rounded-sm text-xs font-semibold bg-stone-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                    {item.ViewCount.toLocaleString("en-CA")} view
                    {item.ViewCount === 1 ? "" : "s"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center border-2 border-dashed border-stone-200 dark:border-gray-700 rounded-sm">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                View metrics will appear here as visitors browse your listings.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}