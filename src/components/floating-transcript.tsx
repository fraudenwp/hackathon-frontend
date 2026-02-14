'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

import { Box, Typography, keyframes } from '@mui/material';

// ----------------------------------------------------------------------

const enterAnim = keyframes`
  from { opacity: 0; transform: translateY(16px) scale(0.92); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const exitAnim = keyframes`
  from { opacity: 1; transform: translateY(0); }
  to { opacity: 0; transform: translateY(-20px) scale(0.9); }
`;

export interface TranscriptItem {
  id: string;
  role: 'user' | 'agent';
  text: string;
}

interface FloatingTranscriptProps {
  items: TranscriptItem[];
  agentName?: string;
}

interface DisplayMessage {
  key: string;
  item: TranscriptItem;
  exiting: boolean;
}

export default function FloatingTranscript({
  items,
  agentName = 'AI',
}: FloatingTranscriptProps) {
  const [current, setCurrent] = useState<DisplayMessage | null>(null);
  const prevIdRef = useRef<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showMessage = useCallback((item: TranscriptItem) => {
    // If there's an existing message, exit it first
    setCurrent((prev) => {
      if (prev && !prev.exiting) {
        return { ...prev, exiting: true };
      }
      return prev;
    });

    // After exit animation, show new message
    setTimeout(() => {
      setCurrent({
        key: `${item.id}-${Date.now()}`,
        item,
        exiting: false,
      });
    }, prevIdRef.current ? 300 : 0);
  }, []);

  useEffect(() => {
    if (items.length === 0) return;

    const latest = items[items.length - 1];

    // New message or updated text
    if (latest.id !== prevIdRef.current) {
      // Clear any pending auto-hide
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      showMessage(latest);
      prevIdRef.current = latest.id;
    } else if (current && !current.exiting && current.item.text !== latest.text) {
      // Same id but text updated (streaming transcription)
      setCurrent((prev) =>
        prev ? { ...prev, item: { ...prev.item, text: latest.text } } : prev
      );
    }
  }, [items, showMessage, current]);

  if (!current) return null;

  const { item, exiting, key } = current;

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 420,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <Box
        key={key}
        sx={{
          animation: exiting
            ? `${exitAnim} 0.3s ease forwards`
            : `${enterAnim} 0.35s ease-out`,
          maxWidth: '92%',
        }}
      >
        <Box
          sx={{
            px: 2.5,
            py: 1,
            borderRadius: 4,
            backdropFilter: 'blur(16px)',
            bgcolor: item.role === 'user'
              ? 'rgba(255, 255, 255, 0.07)'
              : 'rgba(56, 189, 248, 0.07)',
            border: '1px solid',
            borderColor: item.role === 'user'
              ? 'rgba(255, 255, 255, 0.1)'
              : 'rgba(56, 189, 248, 0.12)',
            textAlign: 'center',
            maxHeight: 120,
            overflowY: 'auto',
            '&::-webkit-scrollbar': { width: 3 },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: 'rgba(255,255,255,0.1)',
              borderRadius: 2,
            },
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              fontSize: '0.6rem',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: item.role === 'user'
                ? 'rgba(255,255,255,0.4)'
                : 'rgba(56, 189, 248, 0.6)',
              display: 'block',
              mb: 0.25,
            }}
          >
            {item.role === 'user' ? 'Sen' : agentName}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontSize: '0.85rem',
              color: '#e2e8f0',
              lineHeight: 1.3,
            }}
          >
            {item.text}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
