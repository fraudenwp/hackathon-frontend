'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

import {
  Room,
  RoomEvent,
  Track,
  RemoteTrackPublication,
  RemoteParticipant,
  Participant,
} from 'livekit-client';
import { Icon } from '@iconify/react';
import {
  Box,
  Card,
  IconButton,
  Stack,
  Typography,
  CircularProgress,
  keyframes,
} from '@mui/material';

import { makeCall } from 'src/actions/livekit';
import type { MakeCallResponse } from 'src/types/livekit';

// ----------------------------------------------------------------------

type CallState = 'idle' | 'connecting' | 'connected' | 'error';

interface TranscriptItem {
  id: string;
  role: 'user' | 'agent';
  text: string;
}

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
`;

const wave = keyframes`
  0%, 100% { transform: scaleY(0.4); }
  50% { transform: scaleY(1); }
`;

export default function VoiceCallView() {
  const [callState, setCallState] = useState<CallState>('idle');
  const [agentSpeaking, setAgentSpeaking] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll transcript box
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcripts]);

  const handleCall = useCallback(async () => {
    if (callState === 'connected') {
      roomRef.current?.disconnect();
      roomRef.current = null;
      setCallState('idle');
      setAgentSpeaking(false);
      setProcessingStatus(null);
      setTranscripts([]);
      return;
    }

    try {
      setCallState('connecting');
      setError(null);

      const data: MakeCallResponse = await makeCall();
      const room = new Room();
      roomRef.current = room;

      // Play remote audio tracks
      room.on(
        RoomEvent.TrackSubscribed,
        (track: any, _pub: RemoteTrackPublication, _part: RemoteParticipant) => {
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
        setAgentSpeaking(false);
        setProcessingStatus(null);
      });

      // Agent processing status via data channel (Thinking, Searching, etc.)
      room.on(
        RoomEvent.DataReceived,
        (payload: Uint8Array, _participant?: RemoteParticipant) => {
          try {
            const msg = JSON.parse(new TextDecoder().decode(payload));
            if (msg.type === 'agent_status' && msg.status) {
              // "_done" = LLM finished, clear processing. Speaking/Listening handled by ActiveSpeakers.
              if (msg.status === '_done') {
                setProcessingStatus(null);
              } else {
                setProcessingStatus(msg.status);
              }
            }
          } catch {
            // ignore non-JSON data
          }
        }
      );

      // Agent speaking state via active speakers (source of truth for audio)
      room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        const isAgentSpeaking = speakers.some((s) => s.isAgent);
        setAgentSpeaking(isAgentSpeaking);
        // When agent starts speaking, clear any stale processing status
        if (isAgentSpeaking) {
          setProcessingStatus(null);
        }
      });

      // Transcriptions
      room.on(
        RoomEvent.TranscriptionReceived,
        (segments: any[], participant?: Participant) => {
          const isAgent = participant?.isAgent ?? false;
          console.log('[Transcription]', { isAgent, participantIdentity: participant?.identity, segments });

          for (const seg of segments) {
            if (!seg.text?.trim()) continue;

            const item: TranscriptItem = {
              id: seg.id,
              role: isAgent ? 'agent' : 'user',
              text: seg.text,
            };

            console.log('[Transcript item]', item);

            setTranscripts((prev) => {
              const idx = prev.findIndex((t) => t.id === seg.id);
              if (idx >= 0) {
                const updated = [...prev];
                updated[idx] = item;
                return updated;
              }
              return [...prev, item];
            });
          }
        }
      );

      console.log('[Room] Connecting...', { ws_url: data.ws_url });
      await room.connect(data.ws_url, data.token);
      await room.localParticipant.setMicrophoneEnabled(true);
      console.log('[Room] Connected, mic enabled. Participants:', room.remoteParticipants.size);

      setCallState('connected');
    } catch (err: any) {
      console.error('Voice call error:', err);
      setError(err.response?.data?.detail || 'Bağlantı kurulamadı');
      setCallState('error');
    }
  }, [callState]);

  const isConnected = callState === 'connected';
  const isConnecting = callState === 'connecting';

  // Derive display status: ActiveSpeakers is source of truth for speaking
  const isSpeaking = agentSpeaking;
  const isThinking = !agentSpeaking && !!processingStatus;
  const agentStatus = isSpeaking
    ? 'Speaking...'
    : isThinking
      ? processingStatus
      : 'Listening...';

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '80vh',
      }}
    >
      <Card sx={{ p: 4, minWidth: 400, maxWidth: 500 }}>
        <Stack spacing={3} alignItems="center">
          <Typography variant="h5">Sesli Araştırma</Typography>

          {/* Transcript Box */}
          {isConnected && (
            <Box
              ref={transcriptBoxRef}
              sx={{
                width: '100%',
                maxHeight: 300,
                minHeight: 120,
                overflowY: 'auto',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                p: 2,
                bgcolor: 'background.default',
              }}
            >
              {transcripts.length === 0 ? (
                <Typography
                  variant="body2"
                  color="text.disabled"
                  sx={{ textAlign: 'center', py: 3 }}
                >
                  Start speaking...
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {transcripts.map((t) => (
                    <Box
                      key={t.id}
                      sx={{
                        display: 'flex',
                        justifyContent: t.role === 'user' ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <Box
                        sx={{
                          maxWidth: '80%',
                          px: 1.5,
                          py: 0.75,
                          borderRadius: 2,
                          bgcolor:
                            t.role === 'user' ? 'primary.main' : 'action.selected',
                          color:
                            t.role === 'user' ? 'primary.contrastText' : 'text.primary',
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ fontWeight: 600, display: 'block', mb: 0.25 }}
                        >
                          {t.role === 'user' ? 'You' : 'AI'}
                        </Typography>
                        <Typography variant="body2">{t.text}</Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          )}

          {/* Agent Status Indicator */}
          {isConnected && (
            <Stack direction="row" spacing={1} alignItems="center">
              {isSpeaking ? (
                <Stack
                  direction="row"
                  spacing={0.3}
                  alignItems="center"
                  sx={{ height: 20 }}
                >
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Box
                      key={i}
                      sx={{
                        width: 3,
                        height: 16,
                        bgcolor: 'info.main',
                        borderRadius: 1,
                        animation: `${wave} 0.8s ease-in-out infinite`,
                        animationDelay: `${i * 0.1}s`,
                      }}
                    />
                  ))}
                </Stack>
              ) : isThinking ? (
                <CircularProgress size={16} sx={{ color: 'warning.main' }} />
              ) : (
                <Icon icon="solar:ear-bold" width={18} color="#4caf50" />
              )}
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  color: isSpeaking
                    ? 'info.main'
                    : isThinking
                      ? 'warning.main'
                      : 'success.main',
                  animation: isThinking ? `${pulse} 1.5s ease-in-out infinite` : 'none',
                }}
              >
                {agentStatus}
              </Typography>
            </Stack>
          )}

          {/* Status text when not connected */}
          {!isConnected && (
            <Typography variant="body2" color="text.secondary">
              Press the microphone to start
            </Typography>
          )}

          {/* Call Button */}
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
