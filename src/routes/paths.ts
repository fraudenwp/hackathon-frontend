// ----------------------------------------------------------------------

const ROOTS = {
  AUTH: '/auth',
  HOME: '/',
};

// ----------------------------------------------------------------------

export const paths = {
  page404: '/error/404',
  page500: '/error/500',
  dashboard: '/dashboard/voice',
  voice: '/dashboard/voice',
  documents: '/dashboard/documents',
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
