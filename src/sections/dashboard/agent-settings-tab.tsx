'use client';

import { useState, useCallback } from 'react';

import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';

import { updateAgent } from 'src/actions/agent';
import type { AgentItem, AgentDocumentItem } from 'src/types/agent';

// ----------------------------------------------------------------------

interface Props {
  agent: AgentItem;
  documents: AgentDocumentItem[];
  onAgentUpdate: (agent: AgentItem) => void;
}

export default function AgentSettingsTab({ agent, documents, onAgentUpdate }: Props) {
  const [editPrompt, setEditPrompt] = useState(agent.system_prompt || '');
  const [teachingMode, setTeachingMode] = useState(agent.teaching_mode || 'default');
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    try {
      setSaving(true);
      const updated = await updateAgent(agent.id, {
        system_prompt: editPrompt,
        teaching_mode: teachingMode,
      });
      onAgentUpdate(updated);
      toast.success('Ayarlar kaydedildi');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  }, [agent.id, editPrompt, teachingMode, onAgentUpdate]);

  const hasChanges = editPrompt !== agent.system_prompt || teachingMode !== (agent.teaching_mode || 'default');

  return (
    <Card sx={{ p: 2.5 }}>
      <Stack spacing={2.5}>
        <Typography variant="subtitle1" fontWeight={600}>
          System Prompt
        </Typography>

        {agent.status === 'generating' ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <CircularProgress size={24} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              System prompt oluşturuluyor…
            </Typography>
          </Box>
        ) : (
          <>
            <TextField
              multiline
              minRows={10}
              maxRows={20}
              fullWidth
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              placeholder="Agent'ın system prompt'unu buraya yazın..."
              sx={{
                '& .MuiOutlinedInput-root': {
                  fontSize: '0.875rem',
                  fontFamily: 'monospace',
                  lineHeight: 1.7,
                },
              }}
            />
            <Stack direction="row" justifyContent="flex-end">
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving || !hasChanges}
                size="small"
              >
                {saving ? <CircularProgress size={18} color="inherit" /> : 'Kaydet'}
              </Button>
            </Stack>
          </>
        )}

        <Divider />

        {/* Socratic Mode Toggle */}
        <Stack spacing={1}>
          <Typography variant="subtitle1" fontWeight={600}>
            Sokratik Diyalog Modu
          </Typography>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              px: 2,
              py: 1.5,
              borderRadius: 2,
              bgcolor: teachingMode === 'socratic'
                ? 'rgba(56, 189, 248, 0.06)'
                : 'rgba(255, 255, 255, 0.02)',
              border: '1px solid',
              borderColor: teachingMode === 'socratic'
                ? 'rgba(56, 189, 248, 0.15)'
                : 'rgba(255, 255, 255, 0.04)',
              transition: 'all 0.2s ease',
            }}
          >
            <Stack spacing={0.25}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Icon
                  icon="mdi:head-question-outline"
                  width={18}
                  color={teachingMode === 'socratic' ? '#38bdf8' : '#64748b'}
                />
                <Typography variant="body2" fontWeight={500} sx={{ fontSize: '0.85rem' }}>
                  {teachingMode === 'socratic' ? 'Aktif' : 'Kapalı'}
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem' }}>
                Agent direkt cevap vermek yerine sorularla öğretir
              </Typography>
            </Stack>
            <Switch
              checked={teachingMode === 'socratic'}
              onChange={(_, checked) => setTeachingMode(checked ? 'socratic' : 'default')}
              sx={{
                '& .MuiSwitch-switchBase.Mui-checked': {
                  color: '#38bdf8',
                },
                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                  backgroundColor: '#38bdf8',
                },
              }}
            />
          </Stack>
        </Stack>

        <Divider />

        {/* Documents (read-only) */}
        <Typography variant="subtitle1" fontWeight={600}>
          Atanmış Dökümanlar ({documents.length})
        </Typography>

        {documents.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Bu agenta henüz döküman atanmamış. Dökümanlar sayfasından atama yapabilirsiniz.
          </Typography>
        ) : (
          <Stack spacing={0.75}>
            {documents.map((doc) => (
              <Stack
                key={doc.id}
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{
                  px: 1.5,
                  py: 0.85,
                  borderRadius: 1.5,
                  bgcolor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                  transition: 'all 0.15s ease',
                  '&:hover': {
                    bgcolor: 'rgba(255, 255, 255, 0.04)',
                  },
                }}
              >
                <Icon
                  icon={
                    doc.content_type === 'application/pdf'
                      ? 'solar:document-bold'
                      : 'solar:file-text-bold'
                  }
                  width={18}
                  color="#64748b"
                />
                <Typography variant="body2" sx={{ flex: 1, fontSize: '0.825rem' }} noWrap>
                  {doc.filename}
                </Typography>
                <Chip
                  label={doc.status}
                  size="small"
                  variant="outlined"
                  sx={{ height: 22, fontSize: '0.65rem' }}
                />
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
