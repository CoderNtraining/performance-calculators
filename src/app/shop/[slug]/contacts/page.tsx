import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShopContacts } from '@/components/account/ShopContacts';
import { getShop, shops } from '@/config/shops';
import { pageMetadata } from '@/lib/pageMetadata';

export function generateStaticParams() {
  return shops.map((shop) => ({ slug: shop.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = getShop(slug);
  if (!shop) return { title: 'Mailing list', robots: { index: false, follow: false } };
  return {
    ...pageMetadata(`/shop/${shop.slug}/contacts/`, `${shop.name} mailing list`, `Owner view of ${shop.name} opt-ins.`),
    robots: { index: false, follow: false },
  };
}

export default async function ShopContactsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = getShop(slug);
  if (!shop) notFound();
  return <ShopContacts shop={shop} />;
}
