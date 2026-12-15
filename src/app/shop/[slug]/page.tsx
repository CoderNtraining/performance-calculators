import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getShop, shops } from '@/config/shops';
import { Planner } from '@/components/planner/Planner';
import { pageMetadata } from '@/lib/pageMetadata';

export function generateStaticParams() {
  return shops.map((shop) => ({ slug: shop.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = getShop(slug);
  if (!shop) return { title: 'Shop planner' };
  return pageMetadata(
    `/shop/${shop.slug}/`,
    `${shop.name} build planner`,
    `${shop.name} beta embed of the BuildIQ LS planner.`,
  );
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = getShop(slug);
  if (!shop) notFound();

  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading shop planner…</p>}>
      <Planner shop={shop} />
    </Suspense>
  );
}
