// frontend/src/app/products/[slug]/opengraph-image.tsx
import { ImageResponse } from "next/og";
import type { Product } from "@/types";
import { extractDocumentId } from "@/lib/seo";

export const runtime = "edge";

export const alt = "AlpialCanada Product Detail";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const strapiUrl =
  process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://127.0.0.1:1337";

async function getProduct(documentId: string): Promise<Product | null> {
  try {
    const res = await fetch(
      `${strapiUrl}/api/products?filters[documentId][$eq]=${encodeURIComponent(
        documentId,
      )}&populate=Images`,
      { next: { revalidate: 3600 } },
    );

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    return data.data?.[0] || null;
  } catch (error) {
    console.error("OpenGraph image fetch error:", error);
    return null;
  }
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const documentId = extractDocumentId(slug);
  const product = await getProduct(documentId);

  if (!product) {
    return new ImageResponse(
      (
        <div
          style={{
            fontSize: 52,
            background: "#f5f5f4",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#1c1917",
            fontFamily: "serif",
          }}
        >
          <div style={{ display: "flex", fontWeight: 700 }}>AlpialCanada</div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              color: "#b45309",
              marginTop: 16,
              letterSpacing: "3px",
              textTransform: "uppercase",
            }}
          >
            Ottawa • Diecast, Antiques & Collectibles
          </div>
        </div>
      ),
      { ...size },
    );
  }

  const imageUrl = product.Images?.[0]?.url
    ? product.Images[0].url.startsWith("http")
      ? product.Images[0].url
      : `${strapiUrl}${product.Images[0].url}`
    : null;

  const priceFormatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  });

  const titleFontSize =
    product.Name.length > 55 ? 36 : product.Name.length > 35 ? 44 : 54;

  return new ImageResponse(
    (
      <div
        style={{
          background: "#f5f5f4",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          fontFamily: "serif",
        }}
      >
        <div
          style={{
            width: "50%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px",
          }}
        >
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={product.Name}
              style={{
                objectFit: "contain",
                width: "100%",
                height: "100%",
                borderRadius: "4px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
                backgroundColor: "white",
                padding: "10px",
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: "#e7e5e4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#78716c",
                fontSize: 24,
              }}
            >
              No Image
            </div>
          )}
        </div>

        <div
          style={{
            width: "50%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "50px",
            borderLeft: "1px solid #d6d3d1",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "#b45309",
              marginBottom: 16,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "4px",
            }}
          >
            AlpialCanada
          </div>
          <div
            style={{
              display: "flex",
              fontSize: titleFontSize,
              fontWeight: 700,
              color: "#1c1917",
              lineHeight: 1.1,
              marginBottom: 28,
            }}
          >
            {product.Name}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 40,
              color: "#7f1d1d",
              fontWeight: 700,
            }}
          >
            {`${priceFormatter.format(product.Price || 0)} CAD`}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 52,
              fontSize: 16,
              color: "#78716c",
              textTransform: "uppercase",
              letterSpacing: "1.5px",
            }}
          >
            Ottawa, Canada • Local Pickup Available
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}