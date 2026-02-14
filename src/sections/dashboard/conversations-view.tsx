'use client';

import { useState, useEffect, useCallback } from 'react';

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
import { Icon } from '@iconify/react';

import { getAllConversations, generateConversationSummary } from 'src/actions/agent';
import type { AgentConversation } from 'src/types/agent';

const PAGE_SIZE = 10;

export default function ConversationsView() {
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState<string | null>(null);

  const fetchConversations = useCallback(async (currentPage: number) => {
    try {
      setLoading(true);
      const res = await getAllConversations(currentPage, PAGE_SIZE);
      setConversations(res.conversations);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations(1);
  }, [fetchConversations]);

  const handleGenerateSummary = useCallback(
    async (conv: AgentConversation) => {
      if (!conv.agent_id) return;
      try {
        setGeneratingSummary(conv.id);
        const result = await generateConversationSummary(conv.agent_id, conv.id);
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, summary: result.summary } : c))
        );
      } catch (err: any) {
        console.error('Summary generation failed:', err);
      } finally {
        setGeneratingSummary(null);
      }
    },
    []
  );

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '—';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateStr));
  };

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Box>
        <Typography variant="h4" sx={{ mb: 0.5 }}>
          Konuşma Geçmişi
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Tüm sesli konuşmalarınızın geçmişi ve özetleri
        </Typography>
      </Box>

      {/* Stats */}
      <Card sx={{ p: 2 }}>
        <Stack direction="row" spacing={3} alignItems="center">
          <Stack direction="row" spacing={1} alignItems="center">
            <Icon icon="solar:chat-round-bold-duotone" width={24} color="#38bdf8" />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                {total}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Toplam Konuşma
              </Typography>
            </Box>
          </Stack>
          <Divider orientation="vertical" flexItem />
          <Stack direction="row" spacing={1} alignItems="center">
            <Icon icon="solar:lightbulb-minimalistic-bold-duotone" width={24} color="#a78bfa" />
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                {conversations.filter((c) => c.summary).length}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Özet Oluşturuldu
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Card>

      {/* Conversations List */}
      <Card sx={{ p: 2.5 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : conversations.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Icon icon="solar:chat-line-bold-duotone" width={48} color="#64748b" />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Henüz konuşma geçmişi yok
            </Typography>
          </Box>
        ) : (
          <Stack spacing={0}>
            {conversations.map((conv, idx) => {
              const isExpanded = expandedId === conv.id;

              return (
                <Box key={conv.id}>
                  {/* Conversation Header */}
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={2}
                    onClick={() => setExpandedId(isExpanded ? null : conv.id)}
                    sx={{
                      px: 2,
                      py: 1.5,
                      cursor: 'pointer',
                      borderRadius: 2,
                      bgcolor: isExpanded ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        bgcolor: 'rgba(255, 255, 255, 0.03)',
                      },
                    }}
                  >
                    <Icon
                      icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                      width={16}
                      color="#64748b"
                      style={{ transition: 'transform 0.2s ease' }}
                    />

                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flex: 1 }}>
                      <Icon
                        icon={
                          conv.summary
                            ? 'solar:lightbulb-bolt-bold'
                            : 'solar:chat-round-dots-bold-duotone'
                        }
                        width={20}
                        color={conv.summary ? '#a78bfa' : '#64748b'}
                      />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.9rem' }}>
                          {conv.agent_name || 'Agent Konuşması'}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
                          {formatDate(conv.started_at)}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip
                        icon={<Icon icon="solar:clock-circle-bold-duotone" width={14} />}
                        label={formatDuration(conv.total_duration_seconds)}
                        size="small"
                        variant="outlined"
                        sx={{ height: 24, fontSize: '0.7rem' }}
                      />
                      <Chip
                        icon={<Icon icon="solar:chat-line-bold-duotone" width={14} />}
                        label={`${conv.message_count} mesaj`}
                        size="small"
                        variant="outlined"
                        sx={{ height: 24, fontSize: '0.7rem' }}
                      />
                      <Chip
                        label={conv.status === 'ended' ? 'Tamamlandı' : 'Aktif'}
                        size="small"
                        color={conv.status === 'ended' ? 'default' : 'success'}
                        variant="outlined"
                        sx={{ height: 24, fontSize: '0.7rem' }}
                      />
                    </Stack>
                  </Stack>

                  {/* Expanded Content */}
                  <Collapse in={isExpanded}>
                    <Box sx={{ px: 2, pb: 2, pt: 1 }}>
                      {/* Summary Section - Highlighted */}
                      {conv.status === 'ended' && (
                        <Card
                          sx={{
                            mb: 2,
                            p: 2.5,
                            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.06) 0%, rgba(139, 92, 246, 0.04) 100%)',
                            border: '1px solid rgba(99, 102, 241, 0.2)',
                            borderLeft: '4px solid rgba(99, 102, 241, 0.6)',
                            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.08)',
                          }}
                        >
                          {conv.summary ? (
                            <Stack spacing={1.5}>
                              <Stack direction="row" alignItems="center" spacing={1}>
                                <Icon icon="solar:lightbulb-bolt-bold" width={20} color="#a78bfa" />
                                <Typography
                                  variant="subtitle2"
                                  sx={{
                                    fontWeight: 700,
                                    color: '#c4b5fd',
                                    fontSize: '0.8rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.08em',
                                  }}
                                >
                                  Bu Oturumda Neler Öğrenildi
                                </Typography>
                              </Stack>
                              <Typography
                                variant="body2"
                                sx={{
                                  fontSize: '0.9rem',
                                  lineHeight: 1.8,
                                  color: '#e2e8f0',
                                  whiteSpace: 'pre-line',
                                  pl: 3.5,
                                }}
                              >
                                {conv.summary}
                              </Typography>
                            </Stack>
                          ) : (
                            <Stack direction="row" alignItems="center" spacing={2}>
                              {generatingSummary === conv.id ? (
                                <>
                                  <CircularProgress size={18} sx={{ color: '#a78bfa' }} />
                                  <Typography variant="body2" sx={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                                    Özet oluşturuluyor...
                                  </Typography>
                                </>
                              ) : (
                                <>
                                  <Icon icon="mdi:lightbulb-outline" width={20} color="#a78bfa" />
                                  <Typography
                                    variant="body2"
                                    sx={{ flex: 1, fontSize: '0.9rem', color: '#cbd5e1' }}
                                  >
                                    Bu konuşmanın özetini otomatik olarak oluştur
                                  </Typography>
                                  <Button
                                    size="small"
                                    onClick={() => handleGenerateSummary(conv)}
                                    disabled={!conv.agent_id}
                                    sx={{
                                      fontSize: '0.75rem',
                                      textTransform: 'none',
                                      px: 2.5,
                                      py: 0.75,
                                      bgcolor: 'rgba(99, 102, 241, 0.12)',
                                      color: '#c4b5fd',
                                      border: '1px solid rgba(99, 102, 241, 0.25)',
                                      fontWeight: 600,
                                      '&:hover': {
                                        bgcolor: 'rgba(99, 102, 241, 0.2)',
                                      },
                                    }}
                                  >
                                    Özet Oluştur
                                  </Button>
                                </>
                              )}
                            </Stack>
                          )}
                        </Card>
                      )}

                      {/* Messages */}
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          bgcolor: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid rgba(255, 255, 255, 0.04)',
                          maxHeight: 300,
                          overflowY: 'auto',
                        }}
                      >
                        {conv.messages.length === 0 ? (
                          <Typography
                            variant="body2"
                            color="text.disabled"
                            sx={{ textAlign: 'center', py: 2 }}
                          >
                            Mesaj kaydedilmemiş
                          </Typography>
                        ) : (
                          <Stack spacing={1.5}>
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
                                    maxWidth: '75%',
                                    px: 2,
                                    py: 1,
                                    borderRadius: 2.5,
                                    bgcolor:
                                      m.role === 'user'
                                        ? 'rgba(56, 189, 248, 0.12)'
                                        : 'rgba(255, 255, 255, 0.04)',
                                    border: '1px solid',
                                    borderColor:
                                      m.role === 'user'
                                        ? 'rgba(56, 189, 248, 0.2)'
                                        : 'rgba(255, 255, 255, 0.06)',
                                  }}
                                >
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      fontWeight: 600,
                                      display: 'block',
                                      mb: 0.5,
                                      color: m.role === 'user' ? '#7dd3fc' : '#94a3b8',
                                      fontSize: '0.7rem',
                                    }}
                                  >
                                    {m.role === 'user' ? 'Sen' : conv.agent_name || 'Agent'}
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
                                    {m.content}
                                  </Typography>
                                </Box>
                              </Box>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    </Box>
                  </Collapse>

                  {idx < conversations.length - 1 && <Divider sx={{ my: 0.5 }} />}
                </Box>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <Stack
                direction="row"
                justifyContent="center"
                alignItems="center"
                spacing={1.5}
                sx={{ pt: 3 }}
              >
                <IconButton
                  size="small"
                  disabled={page <= 1 || loading}
                  onClick={() => fetchConversations(page - 1)}
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.04)',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.08)' },
                  }}
                >
                  <Icon icon="solar:arrow-left-bold" width={18} />
                </IconButton>
                <Typography variant="body2" color="text.secondary">
                  {page} / {totalPages}
                </Typography>
                <IconButton
                  size="small"
                  disabled={page >= totalPages || loading}
                  onClick={() => fetchConversations(page + 1)}
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.04)',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.08)' },
                  }}
                >
                  <Icon icon="solar:arrow-right-bold" width={18} />
                </IconButton>
              </Stack>
            )}
          </Stack>
        )}
      </Card>
    </Stack>
  );
}
