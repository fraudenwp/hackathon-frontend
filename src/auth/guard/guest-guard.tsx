'use client';

import { useEffect, useState } from 'react';

import { useRouter } from 'next/navigation';

import { useAuthContext } from '../hooks';
import { paths } from 'src/routes/paths';

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export function GuestGuard({ children }: Props) {
  const router = useRouter();

  const { user, loading, authenticated } = useAuthContext();

  const [isChecking, setIsChecking] = useState<boolean>(true);

  useEffect(() => {
    const checkPermissions = (): void => {
      if (loading) {
        return;
      }
      if (authenticated) {
        router.push(paths.dashboardHome);
        return;
      }

      setIsChecking(false);
    };

    checkPermissions();
  }, [authenticated, loading, router, user]);

  if (isChecking) {
      return <div>Loading...</div>;
  }

  return <>{children}</>;
}
