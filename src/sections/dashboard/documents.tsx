'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';

import { uploadDocument, listDocuments, deleteDocument } from 'src/actions/document';
import { listAgents, getDocumentAgents, assignDocumentToAgents } from 'src/actions/agent';
import type { DocumentItem } from 'src/types/document';
import type { AgentItem } from 'src/types/agent';

// ----------------------------------------------------------------------

const STATUS_CONFIG: Record<
  string,
  { label: string; color: 'default' | 'warning' | 'info' | 'success' | 'error' }
> = {
  pending: { label: 'Bekliyor', color: 'default' },
  processing: { label: 'İşleniyor', color: 'warning' },
  ready: { label: 'Hazır', color: 'success' },
  failed: { label: 'Hata', color: 'error' },
};

export default function DocumentsView() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Agent assignment modal state
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignDocId, setAssignDocId] = useState<string | null>(null);
  const [assignDocName, setAssignDocName] = useState('');
  const [allAgents, setAllAgents] = useState<AgentItem[]>([]);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [savingAssignment, setSavingAssignment] = useState(false);

  const fetchDocs = useCallback(async () => {
    try {
      const res = await listDocuments();
      setDocuments(res.documents);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  // Poll for processing documents
  useEffect(() => {
    const hasProcessing = documents.some(
      (d) => d.status === 'pending' || d.status === 'processing'
    );
    if (!hasProcessing) return;

    const interval = setInterval(fetchDocs, 3000);
    return () => clearInterval(interval);
  }, [documents, fetchDocs]);

  const handleUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (fileInputRef.current) fileInputRef.current.value = '';

      try {
        setUploading(true);
        const doc = await uploadDocument(file);
        setDocuments((prev) => [doc, ...prev]);
        toast.success(`${file.name} yüklendi`);
      } catch (err: any) {
        toast.error(err.response?.data?.detail || 'Dosya yüklenemedi');
      } finally {
        setUploading(false);
      }
    },
    []
  );

  const handleDelete = useCallback(async (docId: string, filename: string) => {
    try {
      await deleteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      toast.success(`${filename} silindi`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Silinemedi');
    }
  }, []);

  // Open agent assignment modal
  const handleOpenAssign = useCallback(async (docId: string, docName: string) => {
    setAssignDocId(docId);
    setAssignDocName(docName);
    setAssignDialogOpen(true);
    setLoadingAgents(true);

    try {
      const [agentsRes, docAgents] = await Promise.all([
        listAgents(),
        getDocumentAgents(docId),
      ]);
      setAllAgents(agentsRes.agents);
      setSelectedAgentIds(docAgents.map((a) => a.id));
    } catch {
      toast.error('Agentlar yüklenemedi');
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  const handleToggleAgent = useCallback((agentId: string) => {
    setSelectedAgentIds((prev) =>
      prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]
    );
  }, []);

  const handleSaveAssignment = useCallback(async () => {
    if (!assignDocId) return;
    try {
      setSavingAssignment(true);
      await assignDocumentToAgents(assignDocId, selectedAgentIds);
      toast.success('Agent ataması kaydedildi');
      setAssignDialogOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Atama yapılamadı');
    } finally {
      setSavingAssignment(false);
    }
  }, [assignDocId, selectedAgentIds]);

  return (
    <Box sx={{ p: 3 }}>
      <Card sx={{ p: 3 }}>
        <Stack spacing={3}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h5">Dökümanlar</Typography>
            <Button
              variant="contained"
              startIcon={
                uploading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <Icon icon="solar:upload-bold" width={20} />
                )
              }
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              Dosya Yükle
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".pdf,.txt,.docx"
              onChange={handleUpload}
            />
          </Stack>

          <Typography variant="body2" color="text.secondary">
            PDF, TXT veya DOCX dosyaları yükleyin. AI asistanınız bu dökümanları kullanarak
            sorularınızı yanıtlayacak.
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : documents.length === 0 ? (
            <Box
              sx={{
                textAlign: 'center',
                py: 6,
                border: '2px dashed',
                borderColor: 'divider',
                borderRadius: 2,
              }}
            >
              <Icon icon="solar:document-add-bold" width={48} style={{ opacity: 0.3 }} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Henüz döküman yüklenmedi
              </Typography>
            </Box>
          ) : (
            <List disablePadding>
              {documents.map((doc) => {
                const statusConf = STATUS_CONFIG[doc.status] || STATUS_CONFIG.pending;
                return (
                  <ListItem
                    key={doc.id}
                    sx={{
                      px: 2,
                      py: 1.5,
                      borderRadius: 1,
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Icon
                        icon={
                          doc.content_type === 'application/pdf'
                            ? 'solar:document-bold'
                            : 'solar:file-text-bold'
                        }
                        width={24}
                        color={doc.content_type === 'application/pdf' ? '#e53935' : '#1976d2'}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={doc.filename}
                      secondary={
                        doc.status === 'ready'
                          ? `${doc.chunk_count} parça indekslendi`
                          : doc.status === 'processing'
                            ? 'İşleniyor...'
                            : doc.error_message || undefined
                      }
                    />
                    <ListItemSecondaryAction>
                      <Stack direction="row" spacing={1} alignItems="center">
                        {doc.status === 'processing' && <CircularProgress size={18} />}
                        <Chip
                          label={statusConf.label}
                          color={statusConf.color}
                          size="small"
                          variant="outlined"
                        />
                        <Tooltip title="Agent Ata">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenAssign(doc.id, doc.filename)}
                          >
                            <Icon icon="mdi:robot-outline" width={18} />
                          </IconButton>
                        </Tooltip>
                        <IconButton
                          edge="end"
                          size="small"
                          onClick={() => handleDelete(doc.id, doc.filename)}
                        >
                          <Icon icon="solar:trash-bin-minimalistic-bold" width={18} />
                        </IconButton>
                      </Stack>
                    </ListItemSecondaryAction>
                  </ListItem>
                );
              })}
            </List>
          )}
        </Stack>
      </Card>

      {/* Agent Assignment Dialog */}
      <Dialog
        open={assignDialogOpen}
        onClose={() => !savingAssignment && setAssignDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Agent Ata — {assignDocName}</DialogTitle>
        <DialogContent>
          {loadingAgents ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : allAgents.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              Henüz agent oluşturulmadı. Önce bir agent oluşturun.
            </Typography>
          ) : (
            <List disablePadding>
              {allAgents.map((agent) => {
                const isSelected = selectedAgentIds.includes(agent.id);
                return (
                  <ListItemButton
                    key={agent.id}
                    onClick={() => handleToggleAgent(agent.id)}
                    sx={{ borderRadius: 1 }}
                  >
                    <Checkbox
                      checked={isSelected}
                      disableRipple
                      sx={{ mr: 1 }}
                    />
                    <ListItemText
                      primary={agent.name}
                      secondary={agent.description}
                      secondaryTypographyProps={{
                        noWrap: true,
                        sx: { maxWidth: 300 },
                      }}
                    />
                    <Chip
                      label={agent.status === 'ready' ? 'Hazır' : agent.status === 'generating' ? 'Oluşturuluyor' : 'Hata'}
                      color={agent.status === 'ready' ? 'success' : agent.status === 'generating' ? 'warning' : 'error'}
                      size="small"
                      variant="outlined"
                    />
                  </ListItemButton>
                );
              })}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialogOpen(false)} disabled={savingAssignment}>
            İptal
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveAssignment}
            disabled={savingAssignment || allAgents.length === 0}
          >
            {savingAssignment ? <CircularProgress size={20} /> : 'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
