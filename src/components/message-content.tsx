'use client';

import { useState } from 'react';

import { Box, Typography } from '@mui/material';

// Prefix used for image messages stored in DB
const IMAGE_PREFIX = '__IMAGE__:';

interface MessageContentProps {
  content: string;
}

export default function MessageContent({ content }: MessageContentProps) {
  const [expanded, setExpanded] = useState(false);

  if (content.startsWith(IMAGE_PREFIX)) {
    const imageUrl = content.slice(IMAGE_PREFIX.length);
    return (
      <>
        <Box
          component="img"
          src={imageUrl}
          alt="AI generated visual"
          onClick={() => setExpanded(true)}
          sx={{
            width: '100%',
            maxWidth: 320,
            borderRadius: 1.5,
            cursor: 'pointer',
            transition: 'transform 0.2s ease',
            '&:hover': { transform: 'scale(1.02)' },
          }}
        />

        {/* Fullscreen overlay */}
        {expanded && (
          <Box
            onClick={() => setExpanded(false)}
            sx={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              bgcolor: 'rgba(0, 0, 0, 0.85)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'zoom-out',
            }}
          >
            <Box
              component="img"
              src={imageUrl}
              alt="AI generated visual"
              sx={{
                maxWidth: '90vw',
                maxHeight: '90vh',
                borderRadius: 2,
                objectFit: 'contain',
              }}
            />
          </Box>
        )}
      </>
    );
  }

  return (
    <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
      {content}
    </Typography>
  );
}

export function isImageMessage(content: string): boolean {
  return content.startsWith(IMAGE_PREFIX);
}
