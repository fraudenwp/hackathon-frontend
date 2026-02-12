import { Box } from '@mui/material';

import Sidebar from 'src/components/sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box sx={{ flex: 1, ml: '240px' }}>{children}</Box>
    </Box>
  );
}
