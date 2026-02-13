'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';

import { Icon } from '@iconify/react';
import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

import { paths } from 'src/routes/paths';

// ----------------------------------------------------------------------

const SIDEBAR_WIDTH = 240;

const NAV_ITEMS = [
  {
    title: 'Agentlar',
    path: paths.agents,
    icon: 'mdi:robot-outline',
  },
  {
    title: 'Dökümanlar',
    path: paths.documents,
    icon: 'solar:document-bold',
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: SIDEBAR_WIDTH,
          boxSizing: 'border-box',
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.default',
        },
      }}
    >
      <Box sx={{ p: 3, pb: 2 }}>
        <Typography variant="h6" fontWeight={700}>
          Researcher AI
        </Typography>
      </Box>

      <List sx={{ px: 1.5 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <ListItemButton
              key={item.path}
              component={Link}
              href={item.path}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                px: 2,
                py: 1,
                bgcolor: isActive ? 'primary.main' : 'transparent',
                color: isActive ? 'primary.contrastText' : 'text.primary',
                '&:hover': {
                  bgcolor: isActive ? 'primary.dark' : 'action.hover',
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 36,
                  color: isActive ? 'primary.contrastText' : 'text.secondary',
                }}
              >
                <Icon icon={item.icon} width={22} />
              </ListItemIcon>
              <ListItemText
                primary={item.title}
                primaryTypographyProps={{ variant: 'body2', fontWeight: isActive ? 600 : 400 }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Drawer>
  );
}
