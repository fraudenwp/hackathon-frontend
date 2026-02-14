'use client';

import { useState, useEffect } from 'react';

import { Box, IconButton, Typography, keyframes } from '@mui/material';
import { Icon } from '@iconify/react';

// ----------------------------------------------------------------------

const fadeIn = keyframes`
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const pulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
`;

interface VisualPanelProps {
  imageUrl: string | null;
  isLoading?: boolean;
  onClose?: () => void;
}

export default function VisualPanel({ imageUrl, isLoading = false, onClose }: VisualPanelProps) {
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [imageUrl]);

  // Don't render if nothing to show
  if (!imageUrl && !isLoading) return null;

  return (
    <>
      {/* Expanded overlay */}
      {expanded && imageUrl && (
        <Box
          onClick={() => setExpanded(false)}
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            bgcolor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'zoom-out',
            animation: `${fadeIn} 0.25s ease`,
          }}
        >
          <Box
            component="img"
            src={imageUrl}
            alt="AI Generated Visual"
            sx={{
              maxWidth: '90vw',
              maxHeight: '90vh',
              borderRadius: 3,
              boxShadow: '0 0 60px rgba(56, 189, 248, 0.15)',
            }}
          />
        </Box>
      )}

      {/* Side panel — fixed right */}
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          right: 0,
          width: { xs: '100%', sm: 400, md: 440 },
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          p: 3,
          zIndex: 1200,
          animation: `${fadeIn} 0.4s ease`,
          pointerEvents: 'none',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 400,
            borderRadius: 3,
            overflow: 'hidden',
            border: '1px solid rgba(56, 189, 248, 0.12)',
            bgcolor: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(16px)',
            cursor: imageUrl ? 'zoom-in' : 'default',
            pointerEvents: 'auto',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
          }}
          onClick={() => imageUrl && setExpanded(true)}
        >
          {/* Loading state */}
          {(isLoading || !loaded) && (
            <Box
              sx={{
                width: '100%',
                aspectRatio: '16/10',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                background:
                  'linear-gradient(90deg, rgba(56,189,248,0.03) 25%, rgba(56,189,248,0.08) 50%, rgba(56,189,248,0.03) 75%)',
                backgroundSize: '200% 100%',
                animation: `${shimmer} 1.8s infinite`,
              }}
            >
              {!imageUrl && (
                <>
                  <Icon
                    icon="solar:gallery-bold-duotone"
                    width={40}
                    color="rgba(56, 189, 248, 0.5)"
                    style={{ animation: `${pulse} 2s infinite` } as any}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: 'rgba(255, 255, 255, 0.4)',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      animation: `${pulse} 2s infinite`,
                    }}
                  >
                    Görsel oluşturuluyor…
                  </Typography>
                </>
              )}
            </Box>
          )}

          {/* Image */}
          {imageUrl && (
            <Box
              component="img"
              src={imageUrl}
              alt="AI Generated Visual"
              onLoad={() => setLoaded(true)}
              sx={{
                width: '100%',
                display: loaded ? 'block' : 'none',
                borderRadius: 3,
              }}
            />
          )}

          {/* Close button */}
          {onClose && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                bgcolor: 'rgba(0, 0, 0, 0.5)',
                backdropFilter: 'blur(4px)',
                color: '#94a3b8',
                pointerEvents: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(0, 0, 0, 0.7)',
                  color: '#f1f5f9',
                },
              }}
            >
              <Icon icon="solar:close-circle-bold" width={18} />
            </IconButton>
          )}
        </Box>
      </Box>
    </>
  );
}
