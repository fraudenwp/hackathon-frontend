import type { Metadata } from 'next';

import { AuthGuard } from 'src/auth/guard';
import AgentsListView from 'src/sections/dashboard/agents-list';

export const metadata: Metadata = { title: 'Agentlar' };
export const dynamic = 'force-dynamic';

export default function AgentsPage() {
  return (
    <AuthGuard>
      <AgentsListView />
    </AuthGuard>
  );
}
