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
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    try {
      setSaving(true);
      const updated = await updateAgent(agent.id, { system_prompt: editPrompt });
      onAgentUpdate(updated);
      toast.success('System prompt kaydedildi');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  }, [agent.id, editPrompt, onAgentUpdate]);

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
                disabled={saving || editPrompt === agent.system_prompt}
                size="small"
              >
                {saving ? <CircularProgress size={18} color="inherit" /> : 'Kaydet'}
              </Button>
            </Stack>
          </>
        )}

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
