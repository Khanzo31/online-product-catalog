// frontend/src/app/components/Footer.tsx
import Image from "next/image";
import Link from "next/link";
import type { ProductType } from "@/types";
import {
  BUSINESS_PHONE,
  BUSINESS_PHONE_DISPLAY,
  getCategoryPath,
} from "@/lib/seo";

interface FooterProps {
  productTypes?: ProductType[];
}

export default function Footer({ productTypes = [] }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white mt-auto border-t border-gray-800">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3 text-center md:text-left">
          {/* Column 1: Brand & Location */}
          <div>
            <p className="font-serif text-xl font-semibold tracking-wider text-white">
              AlpialCanada
            </p>
            <p className="mt-3 text-sm text-gray-400 leading-relaxed max-w-sm mx-auto md:mx-0">
              Curated diecast model cars, vintage toys, antiques, and rare
              collectibles available for local pickup in Ottawa, Canada.
            </p>
            <p className="mt-4 inline-flex items-center text-sm text-gray-400">
              <Image
                src="/globe.svg"
                alt="Ottawa, Canada"
                width={14}
                height={14}
                className="mr-2 filter invert opacity-70"
              />
              Located in Ottawa, Ontario, Canada
            </p>
          </div>

          {/* Column 2: Crawlable Collections */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500 mb-4">
              Collections
            </h2>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link
                  href="/search"
                  className="hover:text-white transition-colors"
                >
                  Browse Full Collection
                </Link>
              </li>
              {productTypes.map((type) => (
                <li key={type.documentId}>
                  <Link
                    href={getCategoryPath(type.Name)}
                    className="hover:text-white transition-colors"
                  >
                    {type.Name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact & Pickup */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500 mb-4">
              Contact &amp; Local Pickup
            </h2>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li>
                <a
                  href={`tel:${BUSINESS_PHONE}`}
                  className="hover:text-white transition-colors"
                >
                  Phone / Text: {BUSINESS_PHONE_DISPLAY}
                </a>
              </li>
              <li>
                <a
                  href="mailto:alpialcanada@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  alpialcanada@gmail.com
                </a>
              </li>
              <li className="text-gray-500 text-xs pt-1">
                Inquire directly on any listing to arrange pickup in Ottawa.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-gray-800 text-center">
          <p className="text-xs text-gray-500 uppercase tracking-widest">
            © {currentYear} AlpialCanada. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}