import type { Metadata } from 'next';

import { AuthGuard } from 'src/auth/guard';
import HomeView from 'src/sections/dashboard/home';

export const metadata: Metadata = { title: 'Ana Sayfa' };
export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <AuthGuard>
      <HomeView />
    </AuthGuard>
  );
}
