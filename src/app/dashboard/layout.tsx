import { Box } from '@mui/material';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex' }}>
      <Box sx={{ flex: 1, ml: '240px' }}>{children}</Box>
    </Box>
  );
}
