import { GuildShell } from '@/components/GuildShell';

/** Empty list: each guild page is rendered once on first visit and then served from the CDN. */
export function generateStaticParams() {
  return [];
}

export default function GuildLayout({ children }: { children: React.ReactNode }) {
  return <GuildShell>{children}</GuildShell>;
}
