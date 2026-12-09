import type { MetadataRoute } from "next";

const siteUrl = "https://shakil-ecommerce-bd.vercel.app";

type ProductRow = { slug: string; updated_at?: string | null };

async function getPublishedProducts(): Promise<ProductRow[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) return [];

  try {
    const endpoint = new URL("/rest/v1/products", supabaseUrl);
    endpoint.searchParams.set("select", "slug,updated_at");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("order", "updated_at.desc");

    const response = await fetch(endpoint, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
      next: { revalidate: 3600 },
    });

    if (!response.ok) return [];
    const rows = (await response.json()) as ProductRow[];
    return rows.filter((row) => typeof row.slug === "string" && row.slug.length > 0);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/policies`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/tracking`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const products = await getPublishedProducts();
  const productPages: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${siteUrl}/products/${encodeURIComponent(product.slug)}`,
    lastModified: product.updated_at ? new Date(product.updated_at) : now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticPages, ...productPages];
}
