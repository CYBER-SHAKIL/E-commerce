import type { Metadata } from "next";
import "./globals.css";
import ClientErrorMonitor from "@/components/ClientErrorMonitor";

const siteUrl = "https://shakil-ecommerce-bd.vercel.app";
const siteName = "SHAKIL STORE";
const description =
  "Shop gadgets, fashion, accessories and everyday essentials online at SHAKIL STORE. Convenient shopping, secure checkout and home delivery across Bangladesh.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SHAKIL STORE | Online Shopping in Bangladesh",
    template: "%s | SHAKIL STORE",
  },
  description,
  applicationName: siteName,
  keywords: [
    "Shakil Store",
    "SHAKIL STORE Bangladesh",
    "online shopping Bangladesh",
    "buy gadgets online Bangladesh",
    "electronics Bangladesh",
    "fashion online Bangladesh",
    "lifestyle products Bangladesh",
    "home delivery Bangladesh",
  ],
  openGraph: {
    type: "website",
    locale: "en_BD",
    url: siteUrl,
    siteName,
    title: "SHAKIL STORE | Online Shopping in Bangladesh",
    description,
    images: [{ url: "/icon.svg", width: 256, height: 256, alt: "SHAKIL STORE" }],
  },
  twitter: {
    card: "summary",
    title: "SHAKIL STORE | Online Shopping in Bangladesh",
    description,
    images: ["/icon.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  category: "shopping",
  verification: {
    google: "AIgWk9jUWuZnwAX9apVDavcgs_Os_HUpYnbcbyDGZnA",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-BD"><body><ClientErrorMonitor />{children}</body></html>;
}
