'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';

import { getAgent, deleteAgent, getAgentDocuments } from 'src/actions/agent';
import { paths } from 'src/routes/paths';
import type { AgentItem, AgentDocumentItem } from 'src/types/agent';

import AgentSettingsTab from './agent-settings-tab';
import AgentConversationTab from './agent-conversation-tab';

// ----------------------------------------------------------------------

interface Props {
  agentId: string;
}

export default function AgentDetailView({ agentId }: Props) {
  const router = useRouter();
  const [agent, setAgent] = useState<AgentItem | null>(null);
  const [documents, setDocuments] = useState<AgentDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const fetchAgent = useCallback(async () => {
    try {
      const [agentData, docsData] = await Promise.all([
        getAgent(agentId),
        getAgentDocuments(agentId),
      ]);
      setAgent(agentData);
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
      } catch { /* ignore */ }
    }, 3000);
    return () => clearInterval(interval);
  }, [agent?.status, agentId]);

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

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (!agent) return null;

  const statusConf: Record<string, { label: string; color: 'warning' | 'success' | 'error' }> = {
    generating: { label: 'Oluşturuluyor', color: 'warning' },
    ready: { label: 'Hazır', color: 'success' },
    failed: { label: 'Hata', color: 'error' },
  };
  const agentStatusConf = statusConf[agent.status] || statusConf.generating;

  return (
    <Box
      sx={{
        p: 2.5,
        animation: 'fadeIn 0.3s ease',
        '@keyframes fadeIn': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
      }}
    >
      <Stack spacing={2.5}>
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <IconButton
            onClick={() => router.push(paths.agents)}
            size="small"
            aria-label="Geri"
            sx={{
              bgcolor: 'rgba(255, 255, 255, 0.04)',
              '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.08)' },
            }}
          >
            <Icon icon="solar:arrow-left-bold" width={18} />
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h5" noWrap>{agent.name}</Typography>
              <Chip
                label={agentStatusConf.label}
                color={agentStatusConf.color}
                size="small"
                variant="outlined"
                sx={{ height: 24, fontSize: '0.7rem' }}
              />
              {agent.status === 'generating' && <CircularProgress size={14} />}
            </Stack>
            <Typography variant="body2" color="text.secondary" noWrap>
              {agent.description}
            </Typography>
          </Box>
          <Button
            color="error"
            variant="outlined"
            size="small"
            startIcon={<Icon icon="solar:trash-bin-minimalistic-bold" width={16} />}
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

        {tab === 0 && (
          <AgentSettingsTab
            agent={agent}
            documents={documents}
            onAgentUpdate={setAgent}
          />
        )}

        {tab === 1 && (
          <AgentConversationTab agent={agent} />
        )}
      </Stack>
    </Box>
  );
}
