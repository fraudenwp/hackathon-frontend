import type { Metadata } from 'next';

import { AuthGuard } from 'src/auth/guard';
import VoiceCallView from 'src/sections/dashboard/voice-call';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Sesli Araştırma',
};

export default function VoiceCallPage() {
  return (
    <AuthGuard>
      <VoiceCallView />
    </AuthGuard>
  );
}
