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

const SIDEBAR_WIDTH = 220;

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
  {
    title: 'Analytics',
    path: paths.analytics,
    icon: 'solar:chart-bold',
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
          borderRight: '1px solid rgba(255, 255, 255, 0.04)',
          bgcolor: '#0d0d14',
          overflow: 'hidden',
        },
      }}
    >
      <Box sx={{ p: 2.5, pb: 2 }}>
        <Typography
          variant="h6"
          fontWeight={800}
          sx={{
            color: '#f1f5f9',
            letterSpacing: '-0.03em',
            fontSize: '1.15rem',
          }}
        >
          Researcher AI
        </Typography>
      </Box>

      <List sx={{ px: 1, mt: 0.5 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <ListItemButton
              key={item.path}
              component={Link}
              href={item.path}
              sx={{
                borderRadius: '10px',
                mb: 0.5,
                px: 1.5,
                py: 0.85,
                position: 'relative',
                bgcolor: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                color: isActive ? '#f1f5f9' : '#94a3b8',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: isActive ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.04)',
                  color: '#f1f5f9',
                  transform: 'translateX(2px)',
                },
                '&::before': isActive
                  ? {
                      content: '""',
                      position: 'absolute',
                      left: 0,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: 3,
                      height: 20,
                      borderRadius: 1.5,
                      bgcolor: '#f1f5f9',
                    }
                  : {},
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 32,
                  color: isActive ? '#f1f5f9' : '#64748b',
                  transition: 'color 0.2s ease',
                }}
              >
                <Icon icon={item.icon} width={20} />
              </ListItemIcon>
              <ListItemText
                primary={item.title}
                primaryTypographyProps={{
                  variant: 'body2',
                  fontWeight: isActive ? 600 : 400,
                  fontSize: '0.875rem',
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Drawer>
  );
}
