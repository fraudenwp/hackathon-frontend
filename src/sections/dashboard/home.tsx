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
  Chip,
  CircularProgress,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import { makeCall, deleteRoom } from 'src/actions/livekit';
import { listAgents, getAgentDocuments } from 'src/actions/agent';
import type { AgentItem, AgentDocumentItem } from 'src/types/agent';
import type { MakeCallResponse } from 'src/types/livekit';

import VoiceOrb from 'src/components/voice-orb';
import FloatingTranscript from 'src/components/floating-transcript';
import VisualPanel from 'src/components/visual-panel';
import type { TranscriptItem } from 'src/components/floating-transcript';

// ----------------------------------------------------------------------

type CallState = 'idle' | 'connecting' | 'connected' | 'error';

export default function HomeView() {
  const [callState, setCallState] = useState<CallState>('idle');
  const [agentSpeaking, setAgentSpeaking] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [callError, setCallError] = useState<string | null>(null);
  const [visualUrl, setVisualUrl] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  // Agent selection
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<AgentItem | null>(null);
  const [agentDocs, setAgentDocs] = useState<AgentDocumentItem[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const roomRef = useRef<Room | null>(null);
  const roomNameRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load agents
  useEffect(() => {
    (async () => {
      try {
        const res = await listAgents();
        const readyAgents = res.agents.filter((a) => a.status === 'ready');
        setAgents(readyAgents);
        if (readyAgents.length > 0) {
          setSelectedAgent(readyAgents[0]);
        }
      } catch {
        // silently fail
      } finally {
        setAgentsLoading(false);
      }
    })();
  }, []);

  // Load selected agent's documents
  useEffect(() => {
    if (!selectedAgent) {
      setAgentDocs([]);
      return;
    }
    (async () => {
      try {
        const docs = await getAgentDocuments(selectedAgent.id);
        setAgentDocs(docs);
      } catch {
        setAgentDocs([]);
      }
    })();
  }, [selectedAgent]);

  const handleCall = useCallback(async () => {
    if (callState === 'connected') {
      roomRef.current?.disconnect();
      roomRef.current = null;
      if (roomNameRef.current) {
        deleteRoom(roomNameRef.current).catch(() => {});
        roomNameRef.current = null;
      }
      setCallState('idle');
      setAgentSpeaking(false);
      setProcessingStatus(null);
      setVisualUrl(null);
      setIsMuted(false);
      return;
    }

    if (!selectedAgent) return;

    try {
      setCallState('connecting');
      setCallError(null);
      setTranscripts([]);

      const data: MakeCallResponse = await makeCall({ agent_id: selectedAgent.id });
      roomNameRef.current = data.room_name;
      const room = new Room();
      roomRef.current = room;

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

      room.on(
        RoomEvent.DataReceived,
        (payload: Uint8Array, _participant?: RemoteParticipant) => {
          try {
            const msg = JSON.parse(new TextDecoder().decode(payload));
            if (msg.type === 'agent_visual' && msg.url) {
              setVisualUrl(msg.url);
            } else if (msg.type === 'agent_status' && msg.status) {
              if (msg.status === '_done') {
                setProcessingStatus(null);
              } else {
                setProcessingStatus(msg.status);
              }
            }
          } catch {
            /* ignore */
          }
        }
      );

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        setAgentSpeaking(speakers.some((s) => s.isAgent));
      });

      room.on(
        RoomEvent.TranscriptionReceived,
        (segments: any[], participant?: Participant) => {
          const isAgent = participant?.isAgent ?? false;
          for (const seg of segments) {
            if (!seg.text?.trim()) continue;
            const item: TranscriptItem = {
              id: seg.id,
              role: isAgent ? 'agent' : 'user',
              text: seg.text,
            };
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

      await room.connect(data.ws_url, data.token);
      await room.localParticipant.setMicrophoneEnabled(true, {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      });
      setCallState('connected');
    } catch (err: any) {
      console.error('Voice call error:', err);
      setCallError(err.response?.data?.detail || 'Bağlantı kurulamadı');
      setCallState('error');
    }
  }, [callState, selectedAgent]);

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    const newMuted = !isMuted;
    await room.localParticipant.setMicrophoneEnabled(!newMuted);
    setIsMuted(newMuted);
  }, [isMuted]);

  const isConnected = callState === 'connected';
  const isConnecting = callState === 'connecting';
  const isThinking = !!processingStatus;
  const isSpeaking = agentSpeaking && !processingStatus;

  const orbState = (() => {
    if (!isConnected && !isConnecting) return 'idle' as const;
    if (isConnecting) return 'connecting' as const;
    if (isSpeaking) return 'speaking' as const;
    if (isThinking) return 'thinking' as const;
    return 'listening' as const;
  })();

  const statusLabel = isThinking
    ? processingStatus
    : isSpeaking
      ? 'Konuşuyor…'
      : isConnected
        ? 'Dinliyor…'
        : null;

  const canStart = !!selectedAgent && !isConnecting;

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        px: 3,
      }}
    >
      {/* Agent selector — top right */}
      <Box sx={{ position: 'absolute', top: 24, right: 28 }}>
        {agentsLoading ? (
          <CircularProgress size={20} sx={{ color: 'rgba(255,255,255,0.3)' }} />
        ) : (
          <Chip
            label={selectedAgent?.name ?? 'Agent seç'}
            icon={<Icon icon="mdi:robot-outline" width={16} />}
            onClick={(e) => setMenuAnchor(e.currentTarget)}
            disabled={isConnected}
            sx={{
              height: 36,
              fontSize: '0.85rem',
              fontWeight: 500,
              bgcolor: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#e2e8f0',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              '& .MuiChip-icon': { color: '#64748b' },
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          />
        )}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={() => setMenuAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{
            paper: {
              sx: {
                mt: 1,
                bgcolor: '#1a1a24',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 2,
                minWidth: 200,
                '& .MuiMenuItem-root': {
                  fontSize: '0.85rem',
                  py: 1,
                  borderRadius: 1,
                  mx: 0.5,
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.06)' },
                },
              },
            },
          }}
        >
          {agents.length === 0 ? (
            <MenuItem disabled>
              <ListItemText primary="Hazır agent yok" />
            </MenuItem>
          ) : (
            agents.map((a) => (
              <MenuItem
                key={a.id}
                selected={selectedAgent?.id === a.id}
                onClick={() => {
                  setSelectedAgent(a);
                  setMenuAnchor(null);
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <Icon
                    icon="mdi:robot-outline"
                    width={16}
                    color={selectedAgent?.id === a.id ? '#38bdf8' : '#64748b'}
                  />
                </ListItemIcon>
                <ListItemText
                  primary={a.name}
                  primaryTypographyProps={{
                    sx: {
                      color: selectedAgent?.id === a.id ? '#38bdf8' : '#e2e8f0',
                      fontWeight: selectedAgent?.id === a.id ? 600 : 400,
                    },
                  }}
                />
              </MenuItem>
            ))
          )}
        </Menu>
      </Box>

      {/* Main content — centered */}
      <Stack spacing={1} alignItems="center" sx={{ maxWidth: 480, width: '100%' }}>
        {/* Floating transcript */}
        {isConnected && (
          <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', mb: 1 }}>
            <FloatingTranscript
              items={transcripts}
              agentName={selectedAgent?.name ?? 'AI'}
            />
          </Box>
        )}

        {/* Status label */}
        {statusLabel && (
          <Typography
            variant="caption"
            sx={{
              color: 'rgba(255, 255, 255, 0.4)',
              fontWeight: 600,
              fontSize: '0.7rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              mb: 0.5,
            }}
          >
            {statusLabel}
          </Typography>
        )}

        {/* Orb */}
        <VoiceOrb
          state={orbState}
          onClick={canStart ? handleCall : () => {}}
          disabled={!canStart}
          size={160}
        />

        {/* Agent name under orb */}
        {selectedAgent && !isConnected && (
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(255, 255, 255, 0.5)',
              fontSize: '0.85rem',
              fontWeight: 500,
              mt: 1,
            }}
          >
            {selectedAgent.name}
          </Typography>
        )}

        {/* Idle prompt */}
        {!isConnected && !isConnecting && (
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(255, 255, 255, 0.25)',
              fontSize: '0.75rem',
            }}
          >
            {selectedAgent ? 'Başlamak için dokunun' : 'Önce bir agent seçin'}
          </Typography>
        )}

        {/* Connecting */}
        {isConnecting && (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
            <CircularProgress size={14} sx={{ color: 'rgba(255, 255, 255, 0.4)' }} />
            <Typography
              variant="body2"
              sx={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '0.8rem' }}
            >
              Bağlanıyor…
            </Typography>
          </Stack>
        )}

        {/* Controls when connected */}
        {isConnected && (
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
            <IconButton
              onClick={toggleMute}
              aria-label={isMuted ? 'Sesi aç' : 'Sesi kapat'}
              sx={{
                width: 48,
                height: 48,
                bgcolor: isMuted
                  ? 'rgba(239, 68, 68, 0.15)'
                  : 'rgba(255, 255, 255, 0.05)',
                border: '1px solid',
                borderColor: isMuted
                  ? 'rgba(239, 68, 68, 0.3)'
                  : 'rgba(255, 255, 255, 0.08)',
                color: isMuted ? '#f87171' : '#64748b',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: isMuted
                    ? 'rgba(239, 68, 68, 0.2)'
                    : 'rgba(255, 255, 255, 0.08)',
                },
              }}
            >
              <Icon
                icon={isMuted ? 'solar:microphone-3-bold-duotone' : 'solar:microphone-3-bold'}
                width={22}
              />
            </IconButton>

            <IconButton
              onClick={handleCall}
              aria-label="Aramayı sonlandır"
              sx={{
                width: 48,
                height: 48,
                bgcolor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#f87171',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: 'rgba(239, 68, 68, 0.2)',
                },
              }}
            >
              <Icon icon="solar:phone-bold" width={22} />
            </IconButton>
          </Stack>
        )}

        {/* Visual panel — shows AI-generated image */}
        {visualUrl && (
          <VisualPanel imageUrl={visualUrl} onClose={() => setVisualUrl(null)} />
        )}

        {/* End call button when connected */}
        {isConnected && (
          <Box
            onClick={handleCall}
            sx={{
              mt: 2,
              width: 44,
              height: 44,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#f87171',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              '&:hover': {
                bgcolor: 'rgba(239, 68, 68, 0.2)',
                transform: 'scale(1.08)',
              },
            }}
          >
            <Icon icon="solar:phone-bold" width={20} />
          </Box>
        )}

        {callError && (
          <Typography variant="body2" color="error" sx={{ fontSize: '0.8rem', mt: 1 }}>
            {callError}
          </Typography>
        )}

        {/* Documents list — below orb */}
        {!isConnected && selectedAgent && agentDocs.length > 0 && (
          <Box sx={{ mt: 4, width: '100%' }}>
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255, 255, 255, 0.3)',
                fontWeight: 600,
                fontSize: '0.65rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'block',
                mb: 1,
                textAlign: 'center',
              }}
            >
              Erişebildiği Dökümanlar
            </Typography>
            <Stack spacing={0.5} alignItems="center">
              {agentDocs.map((doc) => (
                <Stack
                  key={doc.id}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{
                    px: 2,
                    py: 0.75,
                    borderRadius: 2,
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.04)',
                    width: 'fit-content',
                    maxWidth: '100%',
                  }}
                >
                  <Icon
                    icon={
                      doc.content_type?.includes('pdf')
                        ? 'solar:document-bold'
                        : 'solar:file-text-bold'
                    }
                    width={14}
                    color="#475569"
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '0.75rem',
                      color: '#64748b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {doc.filename}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}
      </Stack>
    </Box>
  );
}
