import { getSession } from '@/lib/session';
import { redirect } from 'next/navigation';

export default async function DashboardRootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session.user?.refreshToken) {
    if (session.user) await session.destroy();
    redirect('/');
  }
  return <>{children}</>;
}
