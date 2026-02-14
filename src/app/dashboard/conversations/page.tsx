import { CONFIG } from 'src/global-config';

import ConversationsView from 'src/sections/dashboard/conversations-view';
import { AuthGuard } from 'src/auth/guard/auth-guard';

// ----------------------------------------------------------------------

export const metadata = { title: `Konuşmalar - ${CONFIG.site.name}` };

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <AuthGuard>
      <ConversationsView />
    </AuthGuard>
  );
}
