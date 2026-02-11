'use client';

import { useEffect } from 'react';

import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';


export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.push('/auth/sign-in');
  }, [router]);

  return (
    <Box
      sx={{
        px: 5,
        width: 1,
        flexGrow: 1,
        minHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      Loading...
    </Box>
  );
}
