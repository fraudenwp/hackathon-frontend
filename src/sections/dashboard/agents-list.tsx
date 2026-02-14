'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';

import { createAgent, listAgents } from 'src/actions/agent';
import { paths } from 'src/routes/paths';
import type { AgentItem, AgentCreateData } from 'src/types/agent';
import { agentCreateSchema } from 'src/types/agent';

// ----------------------------------------------------------------------

const AGENT_TEMPLATES = [
  { label: 'Boş', name: '', description: '' },
  {
    label: 'Hukuk Danışmanı',
    name: 'Hukuk Danışmanı',
    description:
      'Türk hukuku, sözleşme analizi, iş hukuku ve ticaret hukuku konularında uzman. Yasal metinleri sadeleştirir, madde bazlı analiz yapar ve hukuki riskleri değerlendirir.',
  },
  {
    label: 'Finansal Analist',
    name: 'Finansal Analist',
    description:
      'Bilanço ve gelir tablosu analizi, finansal oran hesaplaması, yatırım değerlendirmesi ve bütçe planlaması konularında uzman. Şirket mali tablolarını yorumlar ve finansal öneriler sunar.',
  },
  {
    label: 'Tıbbi Asistan',
    name: 'Tıbbi Asistan',
    description:
      'Tıbbi literatür taraması, ilaç etkileşimleri, klinik kılavuzlar ve hasta bilgilendirme dökümanları konularında uzman. Tıbbi terimleri anlaşılır dile çevirir ve güncel araştırmaları özetler.',
  },
];

const STATUS_CONFIG: Record<string, { label: string; color: 'warning' | 'success' | 'error' }> = {
  generating: { label: 'Oluşturuluyor', color: 'warning' },
  ready: { label: 'Hazır', color: 'success' },
  failed: { label: 'Hata', color: 'error' },
};

export default function AgentsListView() {
  const router = useRouter();
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AgentCreateData>({
    resolver: zodResolver(agentCreateSchema),
    defaultValues: { name: '', description: '' },
  });

  const nameValue = watch('name');
  const descriptionValue = watch('description');

  const fetchAgents = useCallback(async () => {
    try {
      const res = await listAgents();
      setAgents(res.agents);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  // Poll for generating agents
  useEffect(() => {
    const hasGenerating = agents.some((a) => a.status === 'generating');
    if (!hasGenerating) return;
    const interval = setInterval(fetchAgents, 3000);
    return () => clearInterval(interval);
  }, [agents, fetchAgents]);

  const onSubmit = useCallback(
    async (data: AgentCreateData) => {
      try {
        setCreating(true);
        const agent = await createAgent(data);
        setAgents((prev) => [agent, ...prev]);
        setDialogOpen(false);
        reset();
        setSelectedTemplate(0);
        toast.success('Agent oluşturuluyor…');
      } catch (err: any) {
        toast.error(err.response?.data?.detail || 'Agent oluşturulamadı');
      } finally {
        setCreating(false);
      }
    },
    [reset]
  );

  return (
    <Box sx={{ p: 2.5 }}>
      <Stack spacing={2.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h5">Agentlar</Typography>
          <Button
            variant="contained"
            startIcon={<Icon icon="solar:add-circle-bold" width={18} />}
            onClick={() => setDialogOpen(true)}
            size="small"
          >
            Agent Oluştur
          </Button>
        </Stack>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress size={28} />
          </Box>
        ) : agents.length === 0 ? (
          <Box
            sx={{
              textAlign: 'center',
              py: 8,
              border: '1px dashed',
              borderColor: 'rgba(255, 255, 255, 0.06)',
              borderRadius: 3,
              bgcolor: 'rgba(255, 255, 255, 0.02)',
            }}
          >
            <Icon icon="mdi:robot-outline" width={48} style={{ opacity: 0.25, color: '#94a3b8' }} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              Henüz agent oluşturulmadı
            </Typography>
            <Button
              variant="outlined"
              size="small"
              sx={{ mt: 2 }}
              onClick={() => setDialogOpen(true)}
            >
              İlk agentını oluştur
            </Button>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {agents.map((agent, index) => {
              const statusConf = STATUS_CONFIG[agent.status] || STATUS_CONFIG.generating;
              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={agent.id}>
                  <Card
                    sx={{
                      height: '100%',
                      animation: `fadeInUp 0.3s ease ${index * 0.05}s both`,
                      '@keyframes fadeInUp': {
                        from: { opacity: 0, transform: 'translateY(8px)' },
                        to: { opacity: 1, transform: 'translateY(0)' },
                      },
                      '&:hover': {
                        borderColor: 'rgba(255, 255, 255, 0.1)',
                        boxShadow: '0 8px 32px rgba(255, 255, 255, 0.06)',
                        transform: 'translateY(-2px)',
                      },
                    }}
                  >
                    <CardActionArea
                      onClick={() => router.push(paths.agentDetail(agent.id))}
                      sx={{ height: '100%', p: 0 }}
                    >
                      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                        <Stack spacing={1}>
                          <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Typography variant="subtitle1" fontWeight={600} noWrap sx={{ minWidth: 0, flex: 1 }}>
                              {agent.name}
                            </Typography>
                            <Chip
                              label={statusConf.label}
                              color={statusConf.color}
                              size="small"
                              variant="outlined"
                              sx={{ ml: 1, height: 24, fontSize: '0.7rem' }}
                            />
                          </Stack>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              minHeight: 40,
                              fontSize: '0.825rem',
                            }}
                          >
                            {agent.description}
                          </Typography>

                          <Stack direction="row" spacing={2} alignItems="center">
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <Icon icon="solar:document-bold" width={14} color="#64748b" />
                              <Typography variant="caption" color="text.secondary">
                                {agent.document_count} döküman
                              </Typography>
                            </Stack>
                            {agent.status === 'generating' && (
                              <CircularProgress size={12} sx={{ color: '#94a3b8' }} />
                            )}
                          </Stack>
                        </Stack>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Stack>

      {/* Create Agent Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => !creating && setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>Agent Oluştur</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {AGENT_TEMPLATES.map((tpl, i) => (
                  <Chip
                    key={tpl.label}
                    label={tpl.label}
                    size="small"
                    variant={selectedTemplate === i ? 'filled' : 'outlined'}
                    onClick={() => {
                      setSelectedTemplate(i);
                      setValue('name', tpl.name);
                      setValue('description', tpl.description);
                    }}
                    sx={{
                      cursor: 'pointer',
                      bgcolor: selectedTemplate === i ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                      '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.06)' },
                    }}
                  />
                ))}
              </Stack>
              <TextField
                label="Agent Adı"
                fullWidth
                {...register('name')}
                error={!!errors.name}
                sx={{flexShrink:2}}
                helperText={errors.name?.message}
                InputLabelProps={{ shrink: !!nameValue }}
                autoFocus
              />
              <TextField
                label="Açıklama"
                fullWidth
                multiline
                rows={3}
                placeholder="Bu agent ne yapacak? Hangi konularda uzman olacak?"
                {...register('description')}
                error={!!errors.description}
                helperText={errors.description?.message}
                InputLabelProps={{ shrink: !!descriptionValue }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)} disabled={creating}>
              İptal
            </Button>
            <Button type="submit" variant="contained" disabled={creating} size="small">
              {creating ? <CircularProgress size={18} color="inherit" /> : 'Oluştur'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
