'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';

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
  IconButton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  keyframes,
} from '@mui/material';
import { toast } from 'sonner';

import { getAgent, updateAgent, deleteAgent, getAgentDocuments } from 'src/actions/agent';
import { makeCall } from 'src/actions/livekit';
import { paths } from 'src/routes/paths';
import type { AgentItem, AgentDocumentItem } from 'src/types/agent';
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
  0%, 100% { transform: scaleY(0.4); }
  50% { transform: scaleY(1); }
`;

interface Props {
  agentId: string;
}

export default function AgentDetailView({ agentId }: Props) {
  const router = useRouter();
  const [agent, setAgent] = useState<AgentItem | null>(null);
  const [documents, setDocuments] = useState<AgentDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  // Settings state
  const [editPrompt, setEditPrompt] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Voice call state
  const [callState, setCallState] = useState<CallState>('idle');
  const [agentSpeaking, setAgentSpeaking] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [callError, setCallError] = useState<string | null>(null);

  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);

  // Fetch agent data
  const fetchAgent = useCallback(async () => {
    try {
      const [agentData, docsData] = await Promise.all([
        getAgent(agentId),
        getAgentDocuments(agentId),
      ]);
      setAgent(agentData);
      setEditPrompt(agentData.system_prompt || '');
      setDocuments(docsData);
    } catch {
      toast.error('Agent bulunamadı');
      router.push(paths.agents);
    } finally {
      setLoading(false);
    }
  }, [agentId, router]);

  useEffect(() => {
    fetchAgent();
  }, [fetchAgent]);

  // Poll while generating
  useEffect(() => {
    if (agent?.status !== 'generating') return;
    const interval = setInterval(async () => {
      try {
        const updated = await getAgent(agentId);
        setAgent(updated);
        if (updated.status !== 'generating') {
          setEditPrompt(updated.system_prompt || '');
        }
      } catch { /* ignore */ }
    }, 3000);
    return () => clearInterval(interval);
  }, [agent?.status, agentId]);

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcripts]);

  // Save system prompt
  const handleSave = useCallback(async () => {
    try {
      setSaving(true);
      const updated = await updateAgent(agentId, { system_prompt: editPrompt });
      setAgent(updated);
      toast.success('System prompt kaydedildi');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  }, [agentId, editPrompt]);

  // Delete agent
  const handleDelete = useCallback(async () => {
    if (!window.confirm('Bu agentı silmek istediğinize emin misiniz?')) return;
    try {
      setDeleting(true);
      await deleteAgent(agentId);
      toast.success('Agent silindi');
      router.push(paths.agents);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Silinemedi');
      setDeleting(false);
    }
  }, [agentId, router]);

  // Voice call handler
  const handleCall = useCallback(async () => {
    if (callState === 'connected') {
      roomRef.current?.disconnect();
      roomRef.current = null;
      setCallState('idle');
      setAgentSpeaking(false);
      setProcessingStatus(null);
      return;
    }

    try {
      setCallState('connecting');
      setCallError(null);
      setTranscripts([]);

      const data: MakeCallResponse = await makeCall({ agent_id: agentId });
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
        const speaking = speakers.some((s) => s.isAgent);
        setAgentSpeaking(speaking);
        if (speaking) setProcessingStatus(null);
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
      await room.localParticipant.setMicrophoneEnabled(true);
      setCallState('connected');
    } catch (err: any) {
      console.error('Voice call error:', err);
      setCallError(err.response?.data?.detail || 'Bağlantı kurulamadı');
      setCallState('error');
    }
  }, [callState, agentId]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!agent) return null;

  const isConnected = callState === 'connected';
  const isConnecting = callState === 'connecting';
  const isSpeaking = agentSpeaking;
  const isThinking = !agentSpeaking && !!processingStatus;
  const voiceStatus = isSpeaking
    ? 'Speaking...'
    : isThinking
      ? processingStatus
      : 'Listening...';

  const statusConf: Record<string, { label: string; color: 'warning' | 'success' | 'error' }> = {
    generating: { label: 'Oluşturuluyor', color: 'warning' },
    ready: { label: 'Hazır', color: 'success' },
    failed: { label: 'Hata', color: 'error' },
  };
  const agentStatusConf = statusConf[agent.status] || statusConf.generating;

  return (
    <Box sx={{ p: 3 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={2}>
          <IconButton onClick={() => router.push(paths.agents)}>
            <Icon icon="solar:arrow-left-bold" width={22} />
          </IconButton>
          <Box sx={{ flex: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h5">{agent.name}</Typography>
              <Chip
                label={agentStatusConf.label}
                color={agentStatusConf.color}
                size="small"
                variant="outlined"
              />
              {agent.status === 'generating' && <CircularProgress size={16} />}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {agent.description}
            </Typography>
          </Box>
          <Button
            color="error"
            variant="outlined"
            startIcon={<Icon icon="solar:trash-bin-minimalistic-bold" width={18} />}
            onClick={handleDelete}
            disabled={deleting}
          >
            Sil
          </Button>
        </Stack>

        {/* Tabs */}
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Ayarlar" />
          <Tab label="Konuşma" disabled={agent.status !== 'ready'} />
        </Tabs>

        {/* Settings Tab */}
        {tab === 0 && (
          <Card sx={{ p: 3 }}>
            <Stack spacing={3}>
              <Typography variant="subtitle1" fontWeight={600}>
                System Prompt
              </Typography>
              {agent.status === 'generating' ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <CircularProgress size={24} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    System prompt oluşturuluyor...
                  </Typography>
                </Box>
              ) : (
                <>
                  <TextField
                    multiline
                    rows={12}
                    fullWidth
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="System prompt..."
                  />
                  <Stack direction="row" justifyContent="flex-end">
                    <Button
                      variant="contained"
                      onClick={handleSave}
                      disabled={saving || editPrompt === agent.system_prompt}
                    >
                      {saving ? <CircularProgress size={20} /> : 'Kaydet'}
                    </Button>
                  </Stack>
                </>
              )}

              {/* Documents list */}
              <Typography variant="subtitle1" fontWeight={600}>
                Atanmış Dökümanlar ({documents.length})
              </Typography>
              {documents.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Bu agenta henüz döküman atanmamış. Dökümanlar sayfasından atama yapabilirsiniz.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {documents.map((doc) => (
                    <Stack
                      key={doc.id}
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{ px: 2, py: 1, borderRadius: 1, bgcolor: 'action.hover' }}
                    >
                      <Icon
                        icon={
                          doc.content_type === 'application/pdf'
                            ? 'solar:document-bold'
                            : 'solar:file-text-bold'
                        }
                        width={20}
                      />
                      <Typography variant="body2" sx={{ flex: 1 }}>
                        {doc.filename}
                      </Typography>
                      <Chip label={doc.status} size="small" variant="outlined" />
                    </Stack>
                  ))}
                </Stack>
              )}
            </Stack>
          </Card>
        )}

        {/* Conversation Tab */}
        {tab === 1 && (
          <Card sx={{ p: 3 }}>
            <Stack spacing={3} alignItems="center">
              {/* Transcript Box */}
              {isConnected && (
                <Box
                  ref={transcriptBoxRef}
                  sx={{
                    width: '100%',
                    maxHeight: 350,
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
                      Konuşmaya başlayın...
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
                              {t.role === 'user' ? 'Sen' : agent.name}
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
                      animation: isThinking
                        ? `${pulse} 1.5s ease-in-out infinite`
                        : 'none',
                    }}
                  >
                    {voiceStatus}
                  </Typography>
                </Stack>
              )}

              {/* Idle state */}
              {!isConnected && (
                <Typography variant="body2" color="text.secondary">
                  Mikrofon butonuna basarak konuşmaya başlayın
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

              {callError && (
                <Typography variant="body2" color="error">
                  {callError}
                </Typography>
              )}
            </Stack>
          </Card>
        )}
      </Stack>
    </Box>
  );
}
