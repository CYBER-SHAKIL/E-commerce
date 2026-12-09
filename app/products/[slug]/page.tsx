import type { Metadata } from "next";
import ProductClient from "./ProductClient";

const siteUrl = "https://shakil-ecommerce-bd.vercel.app";

type ProductSeo = { name: string; short_description?: string | null; description?: string | null; slug: string };

async function getProduct(slug: string): Promise<ProductSeo | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) return null;

  try {
    const endpoint = new URL("/rest/v1/products", supabaseUrl);
    endpoint.searchParams.set("select", "name,slug,short_description,description");
    endpoint.searchParams.set("slug", `eq.${slug}`);
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("limit", "1");
    const response = await fetch(endpoint, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as ProductSeo[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) {
    return { title: "Product Not Found", robots: { index: false, follow: true } };
  }

  const description = (product.short_description || product.description || `Shop ${product.name} at SHAKIL STORE with convenient delivery across Bangladesh.`).slice(0, 300);
  const canonical = `${siteUrl}/products/${encodeURIComponent(product.slug)}`;

  return {
    title: `${product.name} - Buy Online in Bangladesh`,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title: `${product.name} | SHAKIL STORE`,
      description,
      siteName: "SHAKIL STORE",
    },
    twitter: {
      card: "summary",
      title: `${product.name} | SHAKIL STORE`,
      description,
    },
  };
}

export default function ProductPage() {
  return <ProductClient />;
}
