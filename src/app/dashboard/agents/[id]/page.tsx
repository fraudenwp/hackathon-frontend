'use client';

import { useParams } from 'next/navigation';

import { AuthGuard } from 'src/auth/guard';
import AgentDetailView from 'src/sections/dashboard/agent-detail';

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <AuthGuard>
      <AgentDetailView agentId={id} />
    </AuthGuard>
  );
}
