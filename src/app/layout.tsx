import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";

const andika = localFont({ src: [{ path: "../../brand/fonts/andika-regular.woff2", weight: "400" }, { path: "../../brand/fonts/andika-bold.woff2", weight: "700" }], display: "optional", variable: "--andika" });
// Accents of Vietnamese, Mixteco and others, and Cyrillic. A browser fetches it only when a page has such a letter.
const more = localFont({ src: "../../brand/fonts/andika-more.woff2", weight: "400", display: "swap", preload: false, adjustFontFallback: false, variable: "--andika-more" });
const familjen = localFont({ src: "../../brand/fonts/familjen.woff2", weight: "400 700", display: "optional", variable: "--familjen" });
const description = "For clinics that hand out patient sheets in more than one language. Each translation is compared with the English line by line, and a patient sees it only after a qualified translator and a clinician have signed that exact version.";
export const metadata: Metadata = { metadataBase: new URL(env.appUrl), title: { default: `${product.name}: two people read it before a patient does`, template: `%s | ${product.name}` }, description, openGraph: { siteName: product.name, type: "website", description, images: [{ url: "/share.png", width: 1200, height: 630, alt: "Two overlapping sheets, one in English and one in Spanish, with two signatures" }] }, twitter: { card: "summary_large_image" } };
export const viewport = { themeColor: "#ffffff" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${andika.variable} ${more.variable} ${familjen.variable}`}><body>{children}</body></html>;
}
