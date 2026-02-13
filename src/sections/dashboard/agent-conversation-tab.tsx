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
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  IconButton,
  Stack,
  Typography,
  keyframes,
} from '@mui/material';

import { makeCall } from 'src/actions/livekit';
import { getAgentConversations } from 'src/actions/agent';
import type { AgentItem, AgentConversation } from 'src/types/agent';
import type { MakeCallResponse } from 'src/types/livekit';

// ----------------------------------------------------------------------

interface TranscriptItem {
  id: string;
  role: 'user' | 'agent';
  text: string;
}

type CallState = 'idle' | 'connecting' | 'connected' | 'error';

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
`;

const wave = keyframes`
  0%, 100% { transform: scaleY(0.3); }
  50% { transform: scaleY(1); }
`;

const ripple = keyframes`
  0% { transform: scale(1); opacity: 0.4; }
  100% { transform: scale(1.8); opacity: 0; }
`;

const PAGE_SIZE = 5;

interface Props {
  agent: AgentItem;
}

export default function AgentConversationTab({ agent }: Props) {
  const [callState, setCallState] = useState<CallState>('idle');
  const [agentSpeaking, setAgentSpeaking] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [callError, setCallError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [expandedConvId, setExpandedConvId] = useState<string | null>(null);

  // Pagination state
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [convPage, setConvPage] = useState(1);
  const [convTotalPages, setConvTotalPages] = useState(0);
  const [convTotal, setConvTotal] = useState(0);
  const [convLoading, setConvLoading] = useState(true);

  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);

  // Fetch conversations with pagination
  const fetchConversations = useCallback(async (page: number) => {
    try {
      setConvLoading(true);
      const res = await getAgentConversations(agent.id, page, PAGE_SIZE);
      setConversations(res.conversations);
      setConvTotalPages(res.total_pages);
      setConvTotal(res.total);
      setConvPage(res.page);
    } catch {
      // silently fail
    } finally {
      setConvLoading(false);
    }
  }, [agent.id]);

  useEffect(() => {
    fetchConversations(1);
  }, [fetchConversations]);

  // Auto-scroll transcript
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
      setIsMuted(false);
      return;
    }

    try {
      setCallState('connecting');
      setCallError(null);
      setTranscripts([]);

      const data: MakeCallResponse = await makeCall({ agent_id: agent.id });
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
        // Refresh first page after call ends
        fetchConversations(1);
      });

      room.on(
        RoomEvent.DataReceived,
        (payload: Uint8Array, _participant?: RemoteParticipant) => {
          try {
            const msg = JSON.parse(new TextDecoder().decode(payload));
            if (msg.type === 'agent_status' && msg.status) {
              if (msg.status === '_done') {
                setProcessingStatus(null);
              } else {
                setProcessingStatus(msg.status);
              }
            }
          } catch { /* ignore non-JSON */ }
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
  }, [callState, agent.id, fetchConversations]);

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
  const voiceStatus = isThinking
    ? processingStatus
    : isSpeaking
      ? 'Speaking…'
      : 'Listening…';

  return (
    <Stack spacing={2}>
      {/* Live Voice Call */}
      <Card sx={{ p: 2.5 }}>
        <Stack spacing={2.5} alignItems="center">
          {/* Transcript Box */}
          {isConnected && (
            <Box
              ref={transcriptBoxRef}
              sx={{
                width: '100%',
                maxHeight: 320,
                minHeight: 100,
                overflowY: 'auto',
                borderRadius: 2,
                p: 2,
                bgcolor: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              {transcripts.length === 0 ? (
                <Typography
                  variant="body2"
                  color="text.disabled"
                  sx={{ textAlign: 'center', py: 3 }}
                >
                  Konuşmaya başlayın…
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {transcripts.map((t) => (
                    <Box
                      key={t.id}
                      sx={{
                        display: 'flex',
                        justifyContent: t.role === 'user' ? 'flex-end' : 'flex-start',
                        animation: 'fadeInUp 0.2s ease',
                        '@keyframes fadeInUp': {
                          from: { opacity: 0, transform: 'translateY(4px)' },
                          to: { opacity: 1, transform: 'translateY(0)' },
                        },
                      }}
                    >
                      <Box
                        sx={{
                          maxWidth: '80%',
                          px: 1.5,
                          py: 0.75,
                          borderRadius: 2,
                          bgcolor:
                            t.role === 'user'
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid',
                          borderColor:
                            t.role === 'user'
                              ? 'rgba(255, 255, 255, 0.12)'
                              : 'rgba(255, 255, 255, 0.06)',
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 600,
                            display: 'block',
                            mb: 0.25,
                            color: t.role === 'user' ? '#e2e8f0' : '#94a3b8',
                          }}
                        >
                          {t.role === 'user' ? 'Sen' : agent.name}
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: '0.825rem' }}>
                          {t.text}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          )}

          {/* Status Indicator */}
          {isConnected && (
            <Stack direction="row" spacing={1} alignItems="center">
              {isSpeaking ? (
                <Stack direction="row" spacing={0.3} alignItems="center" sx={{ height: 20 }}>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Box
                      key={i}
                      sx={{
                        width: 3,
                        height: 16,
                        bgcolor: '#e2e8f0',
                        borderRadius: 1,
                        animation: `${wave} 0.8s ease-in-out infinite`,
                        animationDelay: `${i * 0.1}s`,
                      }}
                    />
                  ))}
                </Stack>
              ) : isThinking ? (
                <CircularProgress size={14} sx={{ color: '#94a3b8' }} />
              ) : (
                <Icon icon="solar:ear-bold" width={16} color="#94a3b8" />
              )}
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  color: '#e2e8f0',
                  animation: isThinking ? `${pulse} 1.5s ease-in-out infinite` : 'none',
                }}
              >
                {voiceStatus}
              </Typography>
            </Stack>
          )}

          {/* Idle */}
          {!isConnected && (
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.825rem' }}>
              Mikrofon butonuna basarak konuşmaya başlayın
            </Typography>
          )}

          {/* Call & Mute Buttons */}
          <Stack direction="row" spacing={2} alignItems="center">
            {isConnected && (
              <IconButton
                onClick={toggleMute}
                aria-label={isMuted ? 'Sesi aç' : 'Sesi kapat'}
                sx={{
                  width: 48,
                  height: 48,
                  bgcolor: isMuted ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid',
                  borderColor: isMuted ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                  color: isMuted ? '#f1f5f9' : '#94a3b8',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: isMuted ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                  },
                }}
              >
                <Icon
                  icon={isMuted ? 'solar:microphone-bold-duotone' : 'solar:microphone-bold'}
                  width={22}
                />
              </IconButton>
            )}

            <Box sx={{ position: 'relative' }}>
              {isConnected && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: -4,
                    borderRadius: '50%',
                    border: '2px solid',
                    borderColor: 'rgba(248, 113, 113, 0.3)',
                    animation: `${ripple} 1.5s ease-out infinite`,
                  }}
                />
              )}
              <IconButton
                onClick={handleCall}
                disabled={isConnecting}
                aria-label={isConnected ? 'Aramayı sonlandır' : 'Aramayı başlat'}
                sx={{
                  width: 68,
                  height: 68,
                  position: 'relative',
                  zIndex: 1,
                  bgcolor: isConnected ? '#ef4444' : '#f1f5f9',
                  color: isConnected ? 'white' : '#0a0a0f',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: isConnected ? '#dc2626' : '#e2e8f0',
                    transform: 'scale(1.05)',
                  },
                  '&.Mui-disabled': {
                    bgcolor: 'rgba(255, 255, 255, 0.06)',
                    color: 'rgba(255, 255, 255, 0.2)',
                  },
                }}
              >
                {isConnecting ? (
                  <CircularProgress size={28} color="inherit" />
                ) : (
                  <Icon
                    icon={isConnected ? 'solar:phone-bold' : 'solar:microphone-bold'}
                    width={28}
                  />
                )}
              </IconButton>
            </Box>
          </Stack>

          {callError && (
            <Typography variant="body2" color="error" sx={{ fontSize: '0.825rem' }}>
              {callError}
            </Typography>
          )}
        </Stack>
      </Card>

      {/* Conversation History */}
      <Card sx={{ p: 2.5 }}>
        <Stack spacing={1.5}>
          <Typography variant="subtitle1" fontWeight={600}>
            Konuşma Geçmişi {convTotal > 0 && `(${convTotal})`}
          </Typography>

          {convLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={24} />
            </Box>
          ) : conversations.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
              Henüz konuşma geçmişi yok
            </Typography>
          ) : (
            <>
              {conversations.map((conv) => {
                const isExpanded = expandedConvId === conv.id;
                const date = conv.started_at
                  ? new Intl.DateTimeFormat('tr-TR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date(conv.started_at))
                  : '—';

                return (
                  <Box key={conv.id}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      onClick={() => setExpandedConvId(isExpanded ? null : conv.id)}
                      sx={{
                        px: 1.5,
                        py: 1,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        bgcolor: isExpanded ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                        transition: 'all 0.15s ease',
                        '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.03)' },
                      }}
                    >
                      <Icon
                        icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                        width={14}
                        color="#64748b"
                        style={{ transition: 'transform 0.2s ease' }}
                      />
                      <Typography variant="body2" sx={{ flex: 1, fontSize: '0.825rem' }}>
                        {date}
                      </Typography>
                      <Chip
                        label={`${conv.message_count} mesaj`}
                        size="small"
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.65rem' }}
                      />
                      <Chip
                        label={conv.status === 'active' ? 'Aktif' : 'Tamamlandı'}
                        size="small"
                        color={conv.status === 'active' ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.65rem' }}
                      />
                    </Stack>

                    <Collapse in={isExpanded}>
                      <Box
                        sx={{
                          mx: 1.5,
                          mt: 0.75,
                          mb: 1.5,
                          p: 1.5,
                          borderRadius: 1.5,
                          bgcolor: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid rgba(255, 255, 255, 0.04)',
                          maxHeight: 280,
                          overflowY: 'auto',
                        }}
                      >
                        {conv.messages.length === 0 ? (
                          <Typography
                            variant="body2"
                            color="text.disabled"
                            sx={{ textAlign: 'center', py: 2, fontSize: '0.825rem' }}
                          >
                            Mesaj kaydedilmemiş
                          </Typography>
                        ) : (
                          <Stack spacing={1}>
                            {conv.messages.map((m) => (
                              <Box
                                key={m.id}
                                sx={{
                                  display: 'flex',
                                  justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
                                }}
                              >
                                <Box
                                  sx={{
                                    maxWidth: '80%',
                                    px: 1.5,
                                    py: 0.75,
                                    borderRadius: 2,
                                    bgcolor:
                                      m.role === 'user'
                                        ? 'rgba(255, 255, 255, 0.08)'
                                        : 'rgba(255, 255, 255, 0.03)',
                                    border: '1px solid',
                                    borderColor:
                                      m.role === 'user'
                                        ? 'rgba(255, 255, 255, 0.12)'
                                        : 'rgba(255, 255, 255, 0.06)',
                                  }}
                                >
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      fontWeight: 600,
                                      display: 'block',
                                      mb: 0.25,
                                      color: m.role === 'user' ? '#e2e8f0' : '#94a3b8',
                                    }}
                                  >
                                    {m.role === 'user' ? 'Sen' : agent.name}
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontSize: '0.825rem' }}>
                                    {m.content}
                                  </Typography>
                                </Box>
                              </Box>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    </Collapse>

                    <Divider sx={{ mt: 0.5 }} />
                  </Box>
                );
              })}

              {/* Pagination */}
              {convTotalPages > 1 && (
                <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} sx={{ pt: 1 }}>
                  <IconButton
                    size="small"
                    disabled={convPage <= 1 || convLoading}
                    onClick={() => fetchConversations(convPage - 1)}
                    aria-label="Önceki sayfa"
                    sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.04)',
                      '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.08)' },
                    }}
                  >
                    <Icon icon="solar:arrow-left-bold" width={16} />
                  </IconButton>
                  <Typography variant="caption" color="text.secondary">
                    {convPage} / {convTotalPages}
                  </Typography>
                  <IconButton
                    size="small"
                    disabled={convPage >= convTotalPages || convLoading}
                    onClick={() => fetchConversations(convPage + 1)}
                    aria-label="Sonraki sayfa"
                    sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.04)',
                      '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.08)' },
                    }}
                  >
                    <Icon icon="solar:arrow-right-bold" width={16} />
                  </IconButton>
                </Stack>
              )}
            </>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
