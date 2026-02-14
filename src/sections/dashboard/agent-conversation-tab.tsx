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
  Button,
  Card,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';

import { makeCall, deleteRoom } from 'src/actions/livekit';
import { getAgentConversations, generateConversationSummary } from 'src/actions/agent';
import type { AgentItem, AgentConversation } from 'src/types/agent';
import type { MakeCallResponse } from 'src/types/livekit';

import VoiceOrb from 'src/components/voice-orb';
import FloatingTranscript from 'src/components/floating-transcript';
import VisualPanel from 'src/components/visual-panel';
import MessageContent from 'src/components/message-content';
import type { TranscriptItem } from 'src/components/floating-transcript';

// ----------------------------------------------------------------------

type CallState = 'idle' | 'connecting' | 'connected' | 'error';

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
  const [visualUrl, setVisualUrl] = useState<string | null>(null);
  const [isVisualLoading, setIsVisualLoading] = useState(false);
  const [expandedConvId, setExpandedConvId] = useState<string | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState<string | null>(null);

  // Pagination state
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [convPage, setConvPage] = useState(1);
  const [convTotalPages, setConvTotalPages] = useState(0);
  const [convTotal, setConvTotal] = useState(0);
  const [convLoading, setConvLoading] = useState(true);

  const roomRef = useRef<Room | null>(null);
  const roomNameRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
      setIsMuted(false);
      setVisualUrl(null);
      setIsVisualLoading(false);
      return;
    }

    try {
      setCallState('connecting');
      setCallError(null);
      setTranscripts([]);
      setVisualUrl(null);
      setIsVisualLoading(false);

      const data: MakeCallResponse = await makeCall({ agent_id: agent.id });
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
        setVisualUrl(null);
        setIsVisualLoading(false);
        fetchConversations(1);
      });

      room.on(
        RoomEvent.DataReceived,
        (payload: Uint8Array, _participant?: RemoteParticipant) => {
          try {
            const msg = JSON.parse(new TextDecoder().decode(payload));
            if (msg.type === 'agent_visual_loading') {
              setIsVisualLoading(true);
            } else if (msg.type === 'agent_visual' && msg.url) {
              setVisualUrl(msg.url);
              setIsVisualLoading(false);
            } else if (msg.type === 'agent_status' && msg.status) {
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

  const handleGenerateSummary = useCallback(async (convId: string) => {
    try {
      setGeneratingSummary(convId);
      const result = await generateConversationSummary(agent.id, convId);
      // Update local state
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, summary: result.summary } : c))
      );
    } catch (err: any) {
      console.error('Summary generation failed:', err);
    } finally {
      setGeneratingSummary(null);
    }
  }, [agent.id]);

  const isConnected = callState === 'connected';
  const isConnecting = callState === 'connecting';
  const isThinking = !!processingStatus;
  const isSpeaking = agentSpeaking && !processingStatus;

  // Map to orb state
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

  return (
    <Stack spacing={2}>
      {/* Live Voice Call */}
      <Card
        sx={{
          p: 3,
          position: 'relative',
          overflow: 'hidden',
          minHeight: isConnected ? 420 : 260,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'min-height 0.4s ease',
        }}
      >
        {/* Ambient background glow when active */}
        {isConnected && (
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 300,
              height: 300,
              borderRadius: '50%',
              background: isSpeaking
                ? 'radial-gradient(circle, rgba(56, 189, 248, 0.06) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(99, 102, 241, 0.04) 0%, transparent 70%)',
              transition: 'background 0.5s ease',
              pointerEvents: 'none',
            }}
          />
        )}

        <Stack
          spacing={2.5}
          alignItems="center"
          sx={{ position: 'relative', zIndex: 1, width: '100%' }}
        >
          {/* Floating transcript above the orb */}
          {isConnected && (
            <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', minHeight: 80 }}>
              <FloatingTranscript
                items={transcripts}
                agentName={agent.name}
              />
            </Box>
          )}

          {/* Status label */}
          {statusLabel && (
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255, 255, 255, 0.45)',
                fontWeight: 600,
                fontSize: '0.7rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              {statusLabel}
            </Typography>
          )}

          {/* Voice Orb */}
          <VoiceOrb
            state={orbState}
            onClick={handleCall}
            disabled={isConnecting}
            size={isConnected ? 140 : 120}
          />

          {/* Idle prompt */}
          {!isConnected && !isConnecting && (
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(255, 255, 255, 0.35)',
                fontSize: '0.8rem',
                mt: 1,
              }}
            >
              Başlamak için dokunun
            </Typography>
          )}

          {/* Connecting */}
          {isConnecting && (
            <Stack direction="row" spacing={1} alignItems="center">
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
            <Stack direction="row" spacing={2} alignItems="center">
              <IconButton
                onClick={toggleMute}
                aria-label={isMuted ? 'Sesi aç' : 'Sesi kapat'}
                sx={{
                  width: 44,
                  height: 44,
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
                  width={20}
                />
              </IconButton>

              <IconButton
                onClick={handleCall}
                aria-label="Aramayı sonlandır"
                sx={{
                  width: 44,
                  height: 44,
                  bgcolor: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: '#f87171',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: 'rgba(239, 68, 68, 0.2)',
                  },
                }}
              >
                <Icon icon="solar:phone-bold" width={20} />
              </IconButton>
            </Stack>
          )}

          {/* Visual panel (right side) */}
          {isConnected && (visualUrl || isVisualLoading) && (
            <VisualPanel
              imageUrl={visualUrl}
              isLoading={isVisualLoading}
              onClose={() => {
                setVisualUrl(null);
                setIsVisualLoading(false);
              }}
            />
          )}

          {callError && (
            <Typography variant="body2" color="error" sx={{ fontSize: '0.8rem' }}>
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
                      <Box sx={{ mx: 1.5, mt: 0.75, mb: 1.5 }}>
                        {/* Summary Section */}
                        {conv.status === 'ended' && (
                          <Box
                            sx={{
                              mb: 1.5,
                              p: 2,
                              borderRadius: 2,
                              bgcolor: 'rgba(99, 102, 241, 0.04)',
                              border: '1px solid rgba(99, 102, 241, 0.15)',
                              borderLeft: '3px solid rgba(99, 102, 241, 0.5)',
                            }}
                          >
                            {conv.summary ? (
                              <Stack spacing={1}>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    fontWeight: 600,
                                    color: '#a5b4fc',
                                    fontSize: '0.75rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                  }}
                                >
                                  Bu Oturumda Neler Öğrenildi
                                </Typography>
                                <Typography
                                  variant="body2"
                                  sx={{
                                    fontSize: '0.85rem',
                                    lineHeight: 1.7,
                                    color: '#e2e8f0',
                                    whiteSpace: 'pre-line',
                                  }}
                                >
                                  {conv.summary}
                                </Typography>
                              </Stack>
                            ) : (
                              <Stack direction="row" alignItems="center" spacing={1.5}>
                                {generatingSummary === conv.id ? (
                                  <>
                                    <CircularProgress size={16} sx={{ color: '#a5b4fc' }} />
                                    <Typography variant="body2" sx={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                                      Özet oluşturuluyor...
                                    </Typography>
                                  </>
                                ) : (
                                  <>
                                    <Icon icon="mdi:lightbulb-outline" width={18} color="#a5b4fc" />
                                    <Typography variant="body2" sx={{ flex: 1, fontSize: '0.85rem', color: '#cbd5e1' }}>
                                      Bu konuşmanın özetini oluştur
                                    </Typography>
                                    <Button
                                      size="small"
                                      onClick={() => handleGenerateSummary(conv.id)}
                                      sx={{
                                        fontSize: '0.75rem',
                                        textTransform: 'none',
                                        px: 2,
                                        py: 0.5,
                                        bgcolor: 'rgba(99, 102, 241, 0.1)',
                                        color: '#a5b4fc',
                                        border: '1px solid rgba(99, 102, 241, 0.2)',
                                        '&:hover': {
                                          bgcolor: 'rgba(99, 102, 241, 0.15)',
                                        },
                                      }}
                                    >
                                      Özet Oluştur
                                    </Button>
                                  </>
                                )}
                              </Stack>
                            )}
                          </Box>
                        )}

                        {/* Messages Section */}
                        <Box
                          sx={{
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
                                  <MessageContent content={m.content} />
                                </Box>
                              </Box>
                            ))}
                          </Stack>
                        )}
                        </Box>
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
