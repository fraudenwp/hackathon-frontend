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

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AgentCreateData>({
    resolver: zodResolver(agentCreateSchema),
    defaultValues: { name: '', description: '' },
  });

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
        toast.success('Agent oluşturuluyor...');
      } catch (err: any) {
        toast.error(err.response?.data?.detail || 'Agent oluşturulamadı');
      } finally {
        setCreating(false);
      }
    },
    [reset]
  );

  return (
    <Box sx={{ p: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h5">Agentlar</Typography>
          <Button
            variant="contained"
            startIcon={<Icon icon="solar:add-circle-bold" width={20} />}
            onClick={() => setDialogOpen(true)}
          >
            Agent Oluştur
          </Button>
        </Stack>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : agents.length === 0 ? (
          <Box
            sx={{
              textAlign: 'center',
              py: 8,
              border: '2px dashed',
              borderColor: 'divider',
              borderRadius: 2,
            }}
          >
            <Icon icon="mdi:robot-outline" width={56} style={{ opacity: 0.3 }} />
            <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
              Henüz agent oluşturulmadı
            </Typography>
            <Button
              variant="outlined"
              sx={{ mt: 2 }}
              onClick={() => setDialogOpen(true)}
            >
              İlk agentını oluştur
            </Button>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {agents.map((agent) => {
              const statusConf = STATUS_CONFIG[agent.status] || STATUS_CONFIG.generating;
              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={agent.id}>
                  <Card sx={{ height: '100%' }}>
                    <CardActionArea
                      onClick={() => router.push(paths.agentDetail(agent.id))}
                      sx={{ height: '100%' }}
                    >
                      <CardContent>
                        <Stack spacing={1.5}>
                          <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Typography variant="subtitle1" fontWeight={600} noWrap>
                              {agent.name}
                            </Typography>
                            <Chip
                              label={statusConf.label}
                              color={statusConf.color}
                              size="small"
                              variant="outlined"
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
                            }}
                          >
                            {agent.description}
                          </Typography>

                          <Stack direction="row" spacing={2} alignItems="center">
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <Icon icon="solar:document-bold" width={16} color="#888" />
                              <Typography variant="caption" color="text.secondary">
                                {agent.document_count} döküman
                              </Typography>
                            </Stack>
                            {agent.status === 'generating' && (
                              <CircularProgress size={14} />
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
              <TextField
                label="Agent Adı"
                fullWidth
                {...register('name')}
                error={!!errors.name}
                helperText={errors.name?.message}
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
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} disabled={creating}>
              İptal
            </Button>
            <Button type="submit" variant="contained" disabled={creating}>
              {creating ? <CircularProgress size={20} /> : 'Oluştur'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
