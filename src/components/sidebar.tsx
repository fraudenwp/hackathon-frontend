'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';

import { Icon } from '@iconify/react';
import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import { paths } from 'src/routes/paths';
import { useAuthContext } from 'src/auth/hooks';
import { signOut } from 'src/auth/context/jwt/action';

// ----------------------------------------------------------------------

const SIDEBAR_WIDTH = 220;

const NAV_ITEMS = [
  {
    title: 'Ana Sayfa',
    path: paths.dashboardHome,
    icon: 'solar:home-bold',
    exact: true,
  },
  {
    title: 'İçgörüler',
    path: paths.analytics,
    icon: 'solar:chart-bold',
  },
  {
    title: 'Agentlar',
    path: paths.agents,
    icon: 'mdi:robot-outline',
  },
  {
    title: 'Konuşmalar',
    path: paths.conversations,
    icon: 'solar:chat-round-dots-bold',
  },
  {
    title: 'Dökümanlar',
    path: paths.documents,
    icon: 'solar:document-bold',
  },
  
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, checkUserSession } = useAuthContext();

  const handleLogout = async () => {
    signOut();
    await checkUserSession?.();
    router.replace('/auth/sign-in');
  };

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
          const isActive = (item as any).exact
            ? pathname === item.path
            : pathname === item.path || pathname.startsWith(`${item.path}/`);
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

      {/* User & Logout */}
      <Box sx={{ mt: 'auto', px: 1.5, pb: 2 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            px: 1.5,
            py: 1,
            borderRadius: '10px',
            bgcolor: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.04)',
          }}
        >
          <Box
            sx={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              bgcolor: 'rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon icon="solar:user-bold" width={16} color="#94a3b8" />
          </Box>
          <Typography
            variant="body2"
            sx={{
              flex: 1,
              fontSize: '0.8rem',
              fontWeight: 500,
              color: '#94a3b8',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {user?.username ?? '—'}
          </Typography>
          <IconButton
            onClick={handleLogout}
            size="small"
            aria-label="Çıkış yap"
            sx={{
              color: '#64748b',
              transition: 'all 0.2s ease',
              '&:hover': {
                color: '#f87171',
                bgcolor: 'rgba(239, 68, 68, 0.1)',
              },
            }}
          >
            <Icon icon="solar:logout-2-bold" width={18} />
          </IconButton>
        </Stack>
      </Box>
    </Drawer>
  );
}
