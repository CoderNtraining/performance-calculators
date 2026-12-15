import { ReactNode } from 'react';
import { SiteChrome } from '@/components/site/SiteChrome';

export default function ConsumerLayout({ children }: { children: ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
