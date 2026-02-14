'use client';

import { useState, useEffect } from 'react';

import { Box, IconButton, keyframes } from '@mui/material';
import { Icon } from '@iconify/react';

// ----------------------------------------------------------------------

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1); }
`;

const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

interface VisualPanelProps {
  imageUrl: string | null;
  onClose?: () => void;
}

export default function VisualPanel({ imageUrl, onClose }: VisualPanelProps) {
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [imageUrl]);

  if (!imageUrl) return null;

  return (
    <>
      {/* Expanded overlay */}
      {expanded && (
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

      {/* Inline panel */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 380,
          borderRadius: 3,
          overflow: 'hidden',
          animation: `${fadeIn} 0.4s ease`,
          border: '1px solid rgba(56, 189, 248, 0.12)',
          bgcolor: 'rgba(0, 0, 0, 0.3)',
          cursor: 'zoom-in',
        }}
        onClick={() => setExpanded(true)}
      >
        {/* Loading shimmer */}
        {!loaded && (
          <Box
            sx={{
              width: '100%',
              aspectRatio: '16/9',
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.03) 75%)',
              backgroundSize: '200% 100%',
              animation: `${shimmer} 1.5s infinite`,
            }}
          />
        )}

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
    </>
  );
}
