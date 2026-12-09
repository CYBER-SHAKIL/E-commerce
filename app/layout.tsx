import type { Metadata } from "next";
import "./globals.css";
import ClientErrorMonitor from "@/components/ClientErrorMonitor";
export const metadata: Metadata = {
  title: "SHAKIL STORE | Shop Better, Live Better",
  description: "Discover everyday essentials, gadgets, home and lifestyle products at SHAKIL STORE. Shop online across Bangladesh.",
  metadataBase: new URL("https://shakil-ecommerce-bd.vercel.app"),
  openGraph: { title: "SHAKIL STORE", description: "Premium everyday shopping across Bangladesh.", type: "website", url: "https://shakil-ecommerce-bd.vercel.app" },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><ClientErrorMonitor />{children}</body></html>;
}
