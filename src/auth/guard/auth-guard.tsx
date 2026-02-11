'use client';

import { useCallback, useEffect, useState } from 'react';

import { CONFIG } from 'src/global-config';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { paths } from 'src/routes/paths';

import { useAuthContext } from '../hooks';

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export function AuthGuard({ children }: Props) {
  const router = useRouter();

  const pathname = usePathname();

  const searchParams = useSearchParams();

  const { authenticated, loading } = useAuthContext();

  const [isChecking, setIsChecking] = useState<boolean>(true);

  const createQueryString = useCallback(
    (name: string, value: string) => {
      // @ts-ignore
      const params = new URLSearchParams(searchParams.toString());

      params.set(name, value);

      return params.toString();
    },
    [searchParams]
  );

  const checkPermissions = useCallback((): void => {
    if (loading) {
      return;
    }

    if (!authenticated) {
      const { method } = CONFIG.auth;

      const signInPath = {
        jwt: paths.auth.signIn,
      }[method];

      const href = `${signInPath}?${createQueryString('returnTo', pathname || '')}`;

      router.replace(href);

      return;
    }

    setIsChecking(false);
  }, [authenticated, loading, createQueryString, pathname, router]);

  useEffect(() => {
    checkPermissions();
  }, [authenticated, checkPermissions, loading]);

  if (isChecking) {
    return <div>Loading...</div>;
  }

  return <>{children}</>;
}
