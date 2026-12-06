// frontend/src/app/products/[slug]/ProductDetailClient.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import type { Product, ProductImage } from "@/types";
import ProductInquiryForm from "@/app/components/ProductInquiryForm";
import { useFavorites } from "@/app/context/FavoritesContext";
import RelatedProducts from "@/app/components/RelatedProducts";
import toast from "react-hot-toast";
import SocialShareButtons from "@/app/components/SocialShareButtons";
import RecentlyViewed from "@/app/components/RecentlyViewed";
import AdminControls from "@/app/components/AdminControls";
import {
  BUSINESS_PHONE,
  BUSINESS_PHONE_DISPLAY,
  formatCadPrice,
  getCategoryPath,
} from "@/lib/seo";
import {
  trackGenerateLead,
  trackViewItem,
  trackWishlistEvent,
} from "@/lib/analytics";

import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import Zoom from "yet-another-react-lightbox/plugins/zoom";

const strapiUrl =
  process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://127.0.0.1:1337";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
  pageUrl: string;
}

export default function ProductDetailClient({
  product,
  relatedProducts,
  pageUrl,
}: ProductDetailClientProps) {
  const {
    documentId,
    Name,
    Price,
    Description,
    Images,
    CustomPropertyValues,
    Product: productType,
  } = product;

  const [selectedImage, setSelectedImage] = useState<ProductImage | null>(
    Images?.[0] || null,
  );
  const [announcement, setAnnouncement] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"description" | "specs">(
    "description",
  );

  const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const inquiryFormRef = useRef<HTMLDivElement>(null);

  const { addFavorite, removeFavorite, isFavorite } = useFavorites();

  useEffect(() => {
    trackViewItem({
      documentId,
      name: Name,
      price: Price,
      category: productType?.Name,
    });

    if (documentId) {
      fetch(
        `${strapiUrl}/api/products/${encodeURIComponent(documentId)}/increment-view`,
        {
          method: "POST",
        },
      ).catch(() => {
        // Non-blocking view metric
      });
    }
  }, [documentId, Name, Price, productType?.Name]);

  const handleToggleFavorite = () => {
    const favoriteImageUrl = Images?.[0]?.url;

    if (isFavorite(documentId)) {
      removeFavorite(documentId);
      trackWishlistEvent("remove", { documentId, name: Name, price: Price });
      toast("Removed from Favorites!", {
        icon: "✅",
        style: {
          borderRadius: "10px",
          background: "#4b5563",
          color: "#ffffff",
        },
      });
    } else {
      addFavorite({
        documentId,
        Name,
        Price,
        imageUrl: favoriteImageUrl,
      });
      trackWishlistEvent("add", { documentId, name: Name, price: Price });
      toast("Added to Favorites!", {
        icon: "❤️",
        style: {
          borderRadius: "10px",
          background: "#991b1b",
          color: "#ffffff",
        },
      });
    }
  };

  const scrollToInquiry = () => {
    inquiryFormRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleImageSelect = (image: ProductImage, index: number) => {
    setSelectedImage(image);
    setAnnouncement(
      `Now viewing Image ${index + 1} of ${Images?.length || 0}: ${image.name}`,
    );
  };

  const handleThumbnailKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    currentIndex: number,
  ) => {
    if (!Images || Images.length === 0) return;
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % Images.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + Images.length) % Images.length;
    } else {
      return;
    }
    e.preventDefault();
    const nextImage = Images[nextIndex];
    handleImageSelect(nextImage, nextIndex);
    thumbnailRefs.current[nextIndex]?.focus();
  };

  const handleNextImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!Images || Images.length < 2) return;
    const currentIndex = Images.findIndex(
      (img) => img.id === selectedImage?.id,
    );
    const nextIndex = (currentIndex + 1) % Images.length;
    handleImageSelect(Images[nextIndex], nextIndex);
  };

  const handlePrevImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!Images || Images.length < 2) return;
    const currentIndex = Images.findIndex(
      (img) => img.id === selectedImage?.id,
    );
    const prevIndex = (currentIndex - 1 + Images.length) % Images.length;
    handleImageSelect(Images[prevIndex], prevIndex);
  };

  const selectedImageIndex = Images?.findIndex(
    (img) => img.id === selectedImage?.id,
  );
  const fullSelectedImageUrl = selectedImage
    ? selectedImage.url.startsWith("http")
      ? selectedImage.url
      : `${strapiUrl}${selectedImage.url}`
    : null;

  const formatValue = (value: string | number | boolean | null | undefined) => {
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }
    return value?.toString();
  };

  const propertiesToRender = (productType?.CustomProperties || [])
    .map((propDef) => ({
      name: propDef.name,
      value: CustomPropertyValues?.[propDef.name],
    }))
    .filter(
      (prop) =>
        prop.value !== undefined && prop.value !== null && prop.value !== "",
    );

  const getAltText = (img: ProductImage, index: number) => {
    if (img.alternativeText) return img.alternativeText;
    return `${Name} - View ${index + 1} of ${Images?.length || 0}`;
  };

  const slides = (Images || []).map((img) => ({
    src: img.url.startsWith("http") ? img.url : `${strapiUrl}${img.url}`,
    alt: img.alternativeText || Name,
  }));

  const formattedPrice = formatCadPrice(Price);
  const smsBody = encodeURIComponent(
    `Hi AlpialCanada, I'm interested in "${Name}" (${formattedPrice}) for pickup in Ottawa: ${pageUrl}`,
  );

  return (
    <>
      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={selectedImageIndex}
        slides={slides}
        plugins={[Zoom]}
        animation={{ fade: 250 }}
        zoom={{
          maxZoomPixelRatio: 3,
          scrollToZoom: true,
        }}
      />

      <AdminControls documentId={documentId} />

      <main className="container mx-auto px-4 py-12 sm:px-6 lg:px-8 mb-16 md:mb-0">
        <div aria-live="polite" className="sr-only">
          {announcement}
        </div>

        <nav aria-label="Breadcrumb" className="mb-8">
          <ol
            role="list"
            className="flex flex-wrap items-center space-x-2 text-sm text-gray-500"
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
              <Link
                href="/search"
                className="hover:text-amber-700 transition-colors"
              >
                Collection
              </Link>
            </li>
            {productType?.Name && (
              <>
                <li>
                  <span className="text-gray-300">/</span>
                </li>
                <li>
                  <Link
                    href={getCategoryPath(productType.Name)}
                    className="hover:text-amber-700 transition-colors"
                  >
                    {productType.Name}
                  </Link>
                </li>
              </>
            )}
            <li>
              <span className="text-gray-300">/</span>
            </li>
            <li>
              <span
                aria-current="page"
                className="font-medium text-gray-900 dark:text-gray-100 truncate max-w-[220px] inline-block align-bottom capitalize"
              >
                {Name}
              </span>
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
          <div>
            <div
              role="tabpanel"
              id="gallery-tabpanel"
              aria-labelledby={`gallery-tab-${selectedImage?.id}`}
              className="group aspect-square relative mb-4 overflow-hidden rounded-sm border bg-stone-50 dark:bg-gray-800 dark:border-gray-700 cursor-zoom-in shadow-sm"
              onClick={() => setLightboxOpen(true)}
            >
              {fullSelectedImageUrl ? (
                <Image
                  src={fullSelectedImageUrl}
                  alt={
                    selectedImage
                      ? getAltText(selectedImage, selectedImageIndex ?? 0)
                      : Name
                  }
                  fill
                  className="object-contain hover:opacity-90 transition-opacity"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-gray-500">
                  No Image Available
                </div>
              )}

              <div className="absolute top-4 right-4 bg-white/80 dark:bg-black/50 p-2 rounded-full text-stone-600 dark:text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-sm pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                  />
                </svg>
              </div>

              {Images && Images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 text-white transition hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 text-white transition hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Product image thumbnails"
              className="flex space-x-3 overflow-x-auto pb-2"
              onKeyDown={(e) =>
                handleThumbnailKeyDown(e, selectedImageIndex ?? 0)
              }
            >
              {Images?.map((img, index) => {
                const fullThumbnailUrl = img.url.startsWith("http")
                  ? img.url
                  : `${strapiUrl}${img.url}`;
                return (
                  <button
                    key={img.id}
                    type="button"
                    role="tab"
                    id={`gallery-tab-${img.id}`}
                    aria-controls="gallery-tabpanel"
                    aria-selected={selectedImage?.id === img.id}
                    tabIndex={selectedImage?.id === img.id ? 0 : -1}
                    ref={(el) => {
                      thumbnailRefs.current[index] = el;
                    }}
                    onClick={() => handleImageSelect(img, index)}
                    className={`relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-sm border-2 transition-all ${
                      selectedImage?.id === img.id
                        ? "border-amber-600 opacity-100 ring-2 ring-amber-100"
                        : "border-transparent hover:border-stone-300 opacity-60 hover:opacity-100"
                    } focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2`}
                  >
                    <Image
                      src={fullThumbnailUrl}
                      alt={getAltText(img, index)}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            {productType?.Name && (
              <Link
                href={getCategoryPath(productType.Name)}
                className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 hover:underline mb-2"
              >
                {productType.Name}
              </Link>
            )}

            <h1 className="font-serif text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-100 capitalize">
              {Name}
            </h1>

            <p className="mt-4 text-3xl text-gray-700 dark:text-gray-300 font-light">
              {formattedPrice}
            </p>

            <p className="mt-2 inline-flex items-center gap-2 text-xs uppercase tracking-wider text-stone-600 dark:text-stone-400">
              <span className="h-2 w-2 rounded-full bg-green-600" />
              Available for Local Pickup in Ottawa, ON
            </p>

            <div className="mt-8 hidden md:block">
              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-pressed={isFavorite(documentId)}
                className={`w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-sm transition-colors ${
                  isFavorite(documentId)
                    ? "bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
                    : "bg-red-900 text-white hover:bg-red-800"
                } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-900`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-6 w-6 mr-2 ${
                    isFavorite(documentId)
                      ? "text-red-700 dark:text-red-400"
                      : "text-white"
                  }`}
                  fill={isFavorite(documentId) ? "currentColor" : "none"}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                {isFavorite(documentId)
                  ? "Saved to Favorites"
                  : "Add to Favorites"}
              </button>
            </div>

            <div className="mt-10">
              <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("description")}
                    className={`${
                      activeTab === "description"
                        ? "border-amber-600 text-amber-700 dark:text-amber-500"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:hover:text-gray-300 dark:hover:border-gray-600"
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm tracking-wide uppercase`}
                  >
                    Description
                  </button>
                  {propertiesToRender.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("specs")}
                      className={`${
                        activeTab === "specs"
                          ? "border-amber-600 text-amber-700 dark:text-amber-500"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:hover:text-gray-300 dark:hover:border-gray-600"
                      } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm tracking-wide uppercase`}
                    >
                      Specifications
                    </button>
                  )}
                </nav>
              </div>

              <div className="mt-6">
                {activeTab === "description" && (
                  <article className="prose lg:prose-lg max-w-none dark:prose-invert animate-fade-in-up text-gray-600 dark:text-gray-300 leading-relaxed">
                    <ReactMarkdown>{Description}</ReactMarkdown>
                  </article>
                )}
                {activeTab === "specs" && (
                  <div className="animate-fade-in-up">
                    <dl className="divide-y divide-stone-100 dark:divide-gray-800">
                      {propertiesToRender.map((prop) => (
                        <div
                          key={prop.name}
                          className="grid grid-cols-3 gap-4 py-4"
                        >
                          <dt className="font-medium text-gray-900 dark:text-white col-span-1">
                            {prop.name}
                          </dt>
                          <dd className="col-span-2 text-gray-600 dark:text-gray-300">
                            {formatValue(prop.value)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            </div>

            <div
              ref={inquiryFormRef}
              className="mt-12 border border-stone-200 dark:border-gray-700 shadow-sm pt-8 p-6 sm:p-8 bg-stone-50 dark:bg-gray-800 rounded-sm"
            >
              <h3 className="text-xl font-serif font-semibold mb-2 text-gray-900 dark:text-gray-200">
                Request Information or Arrange Pickup
              </h3>
              <p className="text-sm text-stone-500 dark:text-stone-400 mb-6">
                Local pickup in Ottawa, ON. Reach out by phone, text, or email
                below.
              </p>

              {/* Quick Call / Text CTAs for local Ottawa collectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 pb-6 border-b border-stone-200 dark:border-gray-700">
                <a
                  href={`tel:${BUSINESS_PHONE}`}
                  onClick={() =>
                    trackGenerateLead({
                      documentId,
                      name: Name,
                      price: Price,
                      method: "phone",
                    })
                  }
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border border-stone-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-sm font-medium text-gray-800 dark:text-gray-200 hover:border-amber-700 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-amber-700 dark:text-amber-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                  Call {BUSINESS_PHONE_DISPLAY}
                </a>

                <a
                  href={`sms:${BUSINESS_PHONE}?body=${smsBody}`}
                  onClick={() =>
                    trackGenerateLead({
                      documentId,
                      name: Name,
                      price: Price,
                      method: "sms",
                    })
                  }
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border border-stone-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-sm font-medium text-gray-800 dark:text-gray-200 hover:border-amber-700 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-amber-700 dark:text-amber-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                    />
                  </svg>
                  Text About This Item
                </a>
              </div>

              <ProductInquiryForm
                productId={documentId}
                productName={Name}
                onSuccess={() => {
                  trackGenerateLead({
                    documentId,
                    name: Name,
                    price: Price,
                    method: "inquiry_form",
                  });
                  toast("Your inquiry has been sent!", {
                    icon: "✅",
                    style: {
                      borderRadius: "10px",
                      background: "#166534",
                      color: "#ffffff",
                    },
                  });
                }}
              />
            </div>

            <div className="mt-8">
              <SocialShareButtons url={pageUrl} title={Name} />
            </div>

            <Link
              href={
                productType?.Name
                  ? getCategoryPath(productType.Name)
                  : "/search"
              }
              className="mt-12 inline-block text-amber-700 hover:text-amber-900 dark:hover:text-amber-500 hover:underline focus:outline-none rounded-sm font-medium"
            >
              ← Back to{" "}
              {productType?.Name
                ? `${productType.Name} Collection`
                : "Collection"}
            </Link>
          </div>
        </div>

        <RelatedProducts products={relatedProducts} />

        <RecentlyViewed currentProduct={product} />
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4 md:hidden z-40 flex gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        <button
          type="button"
          onClick={handleToggleFavorite}
          aria-label={
            isFavorite(documentId)
              ? "Remove from Favorites"
              : "Add to Favorites"
          }
          className={`flex-1 flex items-center justify-center py-3 rounded-sm border transition-colors ${
            isFavorite(documentId)
              ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800"
              : "bg-white text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700"
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill={isFavorite(documentId) ? "currentColor" : "none"}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={scrollToInquiry}
          className="flex-[3] bg-red-900 text-white py-3 rounded-sm font-serif text-lg tracking-wide hover:bg-red-800"
        >
          Inquire Now
        </button>
      </div>
    </>
  );
}