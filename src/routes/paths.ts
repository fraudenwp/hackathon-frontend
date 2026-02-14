// ----------------------------------------------------------------------

const ROOTS = {
  AUTH: '/auth',
  HOME: '/',
};

// ----------------------------------------------------------------------

export const paths = {
  page404: '/error/404',
  page500: '/error/500',
  dashboardHome: '/dashboard',
  dashboard: '/dashboard/agents',
  voice: '/dashboard/voice',
  documents: '/dashboard/documents',
  agents: '/dashboard/agents',
  agentDetail: (id: string) => `/dashboard/agents/${id}`,
  conversations: '/dashboard/conversations',
  analytics: '/dashboard/analytics',
  // AUTH
  auth: {
    signIn: `${ROOTS.AUTH}/sign-in`,
    signUp: `${ROOTS.AUTH}/sign-up`,
    // resetPassword: `${ROOTS.AUTH}/reset-password`,
    // verify: `${ROOTS.AUTH}/verify`,
    // updatePassword: `${ROOTS.AUTH}/update-password`,
  },
  home: {
    root: ROOTS.HOME,
  },
};
