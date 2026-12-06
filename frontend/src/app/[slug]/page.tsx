// frontend/src/app/[slug]/page.tsx
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 60;

interface Page {
  id: number;
  Title: string;
  Slug: string;
  Content: string;
}

const strapiUrl =
  process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://127.0.0.1:1337";

async function getPageBySlug(slug: string): Promise<Page | null> {
  const apiUrl = `${strapiUrl}/api/pages?filters[Slug][$eq]=${encodeURIComponent(
    slug,
  )}`;
  try {
    const res = await fetch(apiUrl, { next: { revalidate: 60 } });
    if (!res.ok) {
      console.error("Failed to fetch CMS page:", res.status);
      return null;
    }
    const responseData = await res.json();
    return responseData.data?.[0] || null;
  } catch (error) {
    console.error("Error fetching page by slug:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page) {
    return {
      title: "Page Not Found",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const description = page.Content
    ? page.Content.replace(/[#*_`>\[\]()]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .substring(0, 155) + "..."
    : `Learn more about ${page.Title} on AlpialCanada.`;

  return {
    title: page.Title,
    description,
    alternates: {
      canonical: `/${slug}`,
    },
    openGraph: {
      title: `${page.Title} | AlpialCanada`,
      description,
      url: `https://www.alpialcanada.com/${slug}`,
    },
  };
}

export default async function StaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8 max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol
          role="list"
          className="flex items-center space-x-2 text-sm text-gray-500"
        >
          <li>
            <Link href="/" className="hover:text-amber-700 transition-colors">
              Home
            </Link>
          </li>
          <li>
            <span className="text-gray-300">/</span>
          </li>
          <li>
            <span
              aria-current="page"
              className="font-medium text-gray-900 dark:text-gray-100 capitalize"
            >
              {page.Title}
            </span>
          </li>
        </ol>
      </nav>

      <header className="mb-10 text-center border-b border-stone-200 dark:border-gray-700 pb-10">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-gray-900 dark:text-gray-100 tracking-tight mb-4">
          {page.Title}
        </h1>
        <div className="h-1 w-20 bg-amber-700 mx-auto rounded-full"></div>
      </header>

      <article className="prose prose-lg prose-stone dark:prose-invert max-w-none animate-fade-in-up font-light leading-relaxed">
        <ReactMarkdown>{page.Content}</ReactMarkdown>
      </article>
    </div>
  );
}