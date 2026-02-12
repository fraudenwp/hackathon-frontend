'use client';

import { useState, useRef, useCallback } from 'react';

import {
  Room,
  RoomEvent,
  Track,
  RemoteTrackPublication,
  RemoteParticipant,
} from 'livekit-client';
import { Icon } from '@iconify/react';
import { Box, Card, IconButton, Stack, Typography, CircularProgress } from '@mui/material';

import { makeCall } from 'src/actions/livekit';
import type { MakeCallResponse } from 'src/types/livekit';

// ----------------------------------------------------------------------

type CallState = 'idle' | 'connecting' | 'connected' | 'error';

export default function VoiceCallView() {
  const [callState, setCallState] = useState<CallState>('idle');
  const [error, setError] = useState<string | null>(null);
  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleCall = useCallback(async () => {
    if (callState === 'connected') {
      // Disconnect
      roomRef.current?.disconnect();
      roomRef.current = null;
      setCallState('idle');
      return;
    }

    try {
      setCallState('connecting');
      setError(null);

      const data: MakeCallResponse = await makeCall();

      const room = new Room();
      roomRef.current = room;

      // Play remote audio tracks (AI agent's voice)
      room.on(
        RoomEvent.TrackSubscribed,
        (track: any, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
          if (track.kind === Track.Kind.Audio) {
            const element = track.attach();
            audioRef.current = element;
            document.body.appendChild(element);
          }
        }
      );

      room.on(RoomEvent.TrackUnsubscribed, (track: any) => {
        track.detach().forEach((el: HTMLMediaElement) => el.remove());
      });

      room.on(RoomEvent.Disconnected, () => {
        setCallState('idle');
      });

      // Connect to LiveKit room
      await room.connect(data.ws_url, data.token);

      // Publish microphone
      await room.localParticipant.setMicrophoneEnabled(true);

      setCallState('connected');
    } catch (err: any) {
      console.error('Voice call error:', err);
      setError(err.response?.data?.detail || 'Bağlantı kurulamadı');
      setCallState('error');
    }
  }, [callState]);

  const isConnected = callState === 'connected';
  const isConnecting = callState === 'connecting';

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '80vh',
      }}
    >
      <Card sx={{ p: 5, textAlign: 'center', minWidth: 320 }}>
        <Stack spacing={3} alignItems="center">
          <Typography variant="h5">Sesli Araştırma</Typography>

          <Typography variant="body2" color="text.secondary">
            {isConnected
              ? 'AI ile konuşuyorsunuz...'
              : 'Başlamak için mikrofon butonuna basın'}
          </Typography>

          <IconButton
            onClick={handleCall}
            disabled={isConnecting}
            sx={{
              width: 80,
              height: 80,
              bgcolor: isConnected ? 'error.main' : 'primary.main',
              color: 'white',
              '&:hover': {
                bgcolor: isConnected ? 'error.dark' : 'primary.dark',
              },
              '&.Mui-disabled': {
                bgcolor: 'action.disabledBackground',
                color: 'action.disabled',
              },
            }}
          >
            {isConnecting ? (
              <CircularProgress size={32} color="inherit" />
            ) : (
              <Icon
                icon={isConnected ? 'solar:phone-bold' : 'solar:microphone-bold'}
                width={32}
              />
            )}
          </IconButton>

          {error && (
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          )}
        </Stack>
      </Card>
    </Box>
  );
}
