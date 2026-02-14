'use client';

import { useState, useCallback, useEffect } from 'react';

import { Icon } from '@iconify/react';
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  Typography,
} from '@mui/material';

import { getAnalyticsOverview } from 'src/actions/analytics';
import type { AnalyticsOverview } from 'src/types/analytics';

// ----------------------------------------------------------------------

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return secs > 0 ? `${mins}dk ${secs}s` : `${mins}dk`;
}

export default function AnalyticsView() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await getAnalyticsOverview();
      setData(res);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (!data) {
    return (
      <Box sx={{ textAlign: 'center', py: 12 }}>
        <Typography variant="body2" color="text.secondary">
          Veriler yüklenemedi
        </Typography>
      </Box>
    );
  }

  const maxDaily = Math.max(...data.daily_conversations.map((d) => d.count), 1);

  const statCards = [
    {
      title: 'Toplam Konuşma',
      value: data.total_conversations,
      icon: 'solar:chat-round-dots-bold',
    },
    {
      title: 'Bugün',
      value: data.conversations_today,
      icon: 'solar:calendar-bold',
    },
    {
      title: 'Ort. Süre',
      value: formatDuration(data.avg_duration_seconds),
      icon: 'solar:clock-circle-bold',
    },
    {
      title: 'Toplam Döküman',
      value: data.total_documents,
      icon: 'solar:document-bold',
    },
  ];

  return (
    <Box sx={{ p: 2.5 }}>
      <Stack spacing={2.5}>
        <Typography variant="h5">İçgörüler</Typography>

        {/* Stat Cards */}
        <Grid container spacing={2}>
          {statCards.map((stat, index) => (
            <Grid size={{ xs: 6, md: 3 }} key={stat.title}>
              <Card
                sx={{
                  animation: `fadeInUp 0.3s ease ${index * 0.05}s both`,
                  '@keyframes fadeInUp': {
                    from: { opacity: 0, transform: 'translateY(8px)' },
                    to: { opacity: 1, transform: 'translateY(0)' },
                  },
                }}
              >
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Stack spacing={1}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Icon icon={stat.icon} width={20} color="#64748b" />
                      <Typography variant="caption" color="text.secondary">
                        {stat.title}
                      </Typography>
                    </Stack>
                    <Typography variant="h4" fontWeight={700}>
                      {stat.value}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Daily Conversations Chart */}
        <Card>
          <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
              Son 7 Gün
            </Typography>
            <Stack direction="row" spacing={1} alignItems="flex-end" sx={{ height: 160 }}>
              {data.daily_conversations.map((day) => {
                const barHeight = day.count > 0 ? Math.round((day.count / maxDaily) * 110) : 4;
                const dateLabel = new Date(day.date).toLocaleDateString('tr-TR', {
                  weekday: 'short',
                });
                return (
                  <Stack
                    key={day.date}
                    alignItems="center"
                    spacing={0.5}
                    sx={{ flex: 1 }}
                  >
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                      {day.count}
                    </Typography>
                    <Box
                      sx={{
                        width: '100%',
                        maxWidth: 40,
                        height: barHeight,
                        minHeight: 4,
                        borderRadius: 1,
                        bgcolor: day.count > 0
                          ? 'rgba(99, 102, 241, 0.35)'
                          : 'rgba(255, 255, 255, 0.06)',
                        transition: 'height 0.4s ease, background 0.3s ease',
                        '&:hover': {
                          bgcolor: day.count > 0
                            ? 'rgba(99, 102, 241, 0.5)'
                            : 'rgba(255, 255, 255, 0.1)',
                        },
                      }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.65rem' }}>
                      {dateLabel}
                    </Typography>
                  </Stack>
                );
              })}
            </Stack>
          </CardContent>
        </Card>

        {/* Bottom Row */}
        <Grid container spacing={2}>
          {/* Top Agents */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                  En Aktif Agentlar
                </Typography>
                {data.top_agents.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Henüz konuşma yapılmadı
                  </Typography>
                ) : (
                  <Stack spacing={0.75}>
                    {data.top_agents.map((agent, i) => (
                      <Stack
                        key={agent.id}
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{
                          px: 1.5,
                          py: 0.85,
                          borderRadius: 1.5,
                          bgcolor: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid rgba(255, 255, 255, 0.04)',
                        }}
                      >
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography
                            variant="caption"
                            sx={{
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              bgcolor: 'rgba(255, 255, 255, 0.06)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.7rem',
                            }}
                          >
                            {i + 1}
                          </Typography>
                          <Typography variant="body2" sx={{ fontSize: '0.825rem' }}>
                            {agent.name}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {agent.conversation_count} konuşma
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Document Stats */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card sx={{ height: '100%' }}>
              <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
                  Döküman Durumu
                </Typography>
                <Stack spacing={1}>
                  {[
                    { label: 'Hazır', count: data.documents_ready, icon: 'solar:check-circle-bold' },
                    { label: 'İşleniyor', count: data.documents_processing, icon: 'solar:refresh-circle-bold' },
                    { label: 'Hata', count: data.documents_failed, icon: 'solar:close-circle-bold' },
                  ].map((item) => (
                    <Stack
                      key={item.label}
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      sx={{
                        px: 1.5,
                        py: 0.85,
                        borderRadius: 1.5,
                        bgcolor: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.04)',
                      }}
                    >
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Icon icon={item.icon} width={16} color="#64748b" />
                        <Typography variant="body2" sx={{ fontSize: '0.825rem' }}>
                          {item.label}
                        </Typography>
                      </Stack>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {item.count}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Stack>
    </Box>
  );
}
