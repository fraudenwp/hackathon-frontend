import type { Metadata } from 'next';

import { AuthGuard } from 'src/auth/guard';
import AnalyticsView from 'src/sections/dashboard/analytics';

export const metadata: Metadata = { title: 'Analytics' };
export const dynamic = 'force-dynamic';

export default function AnalyticsPage() {
  return (
    <AuthGuard>
      <AnalyticsView />
    </AuthGuard>
  );
}
