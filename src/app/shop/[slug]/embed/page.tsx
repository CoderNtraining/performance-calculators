import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getShop, shops } from '@/config/shops';
import { ShopEmbedCode } from '@/components/planner/ShopEmbedCode';
import { pageMetadata } from '@/lib/pageMetadata';

export function generateStaticParams() {
  return shops.map((shop) => ({ slug: shop.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = getShop(slug);
  if (!shop) return { title: 'Embed code', robots: { index: false, follow: false } };
  return {
    ...pageMetadata(
      `/shop/${shop.slug}/embed/`,
      `${shop.name} embed code`,
      `Unlisted embed snippet for ${shop.name}.`,
    ),
    robots: { index: false, follow: false },
  };
}

export default async function ShopEmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = getShop(slug);
  if (!shop) notFound();
  return <ShopEmbedCode shop={shop} />;
}
