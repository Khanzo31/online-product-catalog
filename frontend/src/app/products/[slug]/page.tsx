// frontend/src/app/products/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetailClient from "./ProductDetailClient";
import {
  SITE_NAME,
  SITE_URL,
  buildProductSlug,
  extractDocumentId,
  getCategoryPath,
  getProductPath,
  stripMarkdown,
} from "@/lib/seo";
import {
  getProductByDocumentId,
  getRelatedProducts,
  getStrapiMediaUrl,
} from "@/lib/strapi";

export const revalidate = 60;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const documentId = extractDocumentId(slug);
  const product = await getProductByDocumentId(documentId);

  if (!product) {
    return {
      title: "Item No Longer Available",
      description:
        "This listing has been sold or removed. Browse available diecast cars, antiques, and collectibles in Ottawa at AlpialCanada.",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const canonicalPath = getProductPath(product);
  const categoryName = product.Product?.Name;
  const cleanDescription = stripMarkdown(product.Description).substring(0, 140);

  const metaDescription = cleanDescription
    ? `${cleanDescription}... Available for local pickup in Ottawa at ${SITE_NAME}.`
    : `${product.Name}${categoryName ? ` (${categoryName})` : ""} available for local pickup in Ottawa at ${SITE_NAME}.`;

  return {
    title: product.Name,
    description: metaDescription,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${product.Name} | ${SITE_NAME}`,
      description: metaDescription,
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      locale: "en_CA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.Name} | ${SITE_NAME}`,
      description: metaDescription,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const documentId = extractDocumentId(slug);
  const product = await getProductByDocumentId(documentId);

  if (!product) {
    notFound();
  }

  // 308 permanent redirect from legacy /products/[documentId] or outdated slugs
  const expectedSlug = buildProductSlug(product.Name, product.documentId);
  if (slug !== expectedSlug) {
    permanentRedirect(`/products/${expectedSlug}`);
  }

  const relatedProducts = product.Product?.documentId
    ? await getRelatedProducts(
        product.Product.documentId,
        product.documentId,
        4,
      )
    : [];

  const canonicalPath = getProductPath(product);
  const pageUrl = `${SITE_URL}${canonicalPath}`;

  const imageUrls = (product.Images || [])
    .map((img) => getStrapiMediaUrl(img.url))
    .filter((url): url is string => Boolean(url));

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const priceValidUntil = nextYear.toISOString().split("T")[0];

  const breadcrumbItems: {
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }[] = [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    {
      "@type": "ListItem",
      position: 2,
      name: "Browse Collection",
      item: `${SITE_URL}/search`,
    },
  ];

  if (product.Product?.Name) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: product.Product.Name,
      item: `${SITE_URL}${getCategoryPath(product.Product.Name)}`,
    });
  }

  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: product.Name,
    item: pageUrl,
  });

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  const similarProductsSchema = relatedProducts.map((rp) => ({
    "@type": "Product",
    name: rp.Name,
    url: `${SITE_URL}${getProductPath(rp)}`,
    image: getStrapiMediaUrl(rp.Images?.[0]?.url) || undefined,
    offers: {
      "@type": "Offer",
      price: rp.Price,
      priceCurrency: "CAD",
      availability: "https://schema.org/InStock",
    },
  }));

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.Name,
    image: imageUrls.length > 0 ? imageUrls : undefined,
    description:
      stripMarkdown(product.Description) ||
      `${product.Name} available for local pickup in Ottawa at ${SITE_NAME}.`,
    sku: product.SKU || product.documentId,
    category: product.Product?.Name || undefined,
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    offers: {
      "@type": "Offer",
      url: pageUrl,
      priceCurrency: "CAD",
      price: product.Price,
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
      priceValidUntil,
      availableDeliveryMethod:
        "http://purl.org/goodrelations/v1#DeliveryModePickUp",
      seller: {
        "@id": `${SITE_URL}/#store`,
      },
    },
    isSimilarTo:
      similarProductsSchema.length > 0 ? similarProductsSchema : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <ProductDetailClient
        product={product}
        relatedProducts={relatedProducts}
        pageUrl={pageUrl}
      />
    </>
  );
}