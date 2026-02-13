import type { Metadata } from 'next';

import { AuthGuard } from 'src/auth/guard';
import DocumentsView from 'src/sections/dashboard/documents';

export const metadata: Metadata = { title: 'Dökümanlar' };
export const dynamic = 'force-dynamic';

export default function DocumentsPage() {
  return (
    <AuthGuard>
      <DocumentsView />
    </AuthGuard>
  );
}
