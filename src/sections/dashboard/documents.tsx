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
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';

import { uploadDocument, listDocuments, deleteDocument, viewDocument } from 'src/actions/document';
import type { DocumentViewResponse } from 'src/actions/document';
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

  // Text document creation state
  const [textDocOpen, setTextDocOpen] = useState(false);
  const [textDocTitle, setTextDocTitle] = useState('');
  const [textDocContent, setTextDocContent] = useState('');

  // Document viewer state
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerData, setViewerData] = useState<DocumentViewResponse | null>(null);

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

  // Save text as document
  const handleTextDocSave = useCallback(async () => {
    if (!textDocTitle.trim() || !textDocContent.trim()) {
      toast.error('Başlık ve içerik gereklidir');
      return;
    }
    try {
      setUploading(true);
      const blob = new Blob([textDocContent], { type: 'text/plain' });
      const file = new File([blob], `${textDocTitle.trim()}.txt`, { type: 'text/plain' });
      const doc = await uploadDocument(file);
      setDocuments((prev) => [doc, ...prev]);
      setTextDocOpen(false);
      setTextDocTitle('');
      setTextDocContent('');
      toast.success('Metin dökümanı oluşturuldu');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Döküman oluşturulamadı');
    } finally {
      setUploading(false);
    }
  }, [textDocTitle, textDocContent]);

  // View document
  const handleViewDocument = useCallback(async (docId: string) => {
    try {
      setViewerLoading(true);
      setViewerOpen(true);
      const data = await viewDocument(docId);
      setViewerData(data);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Doküman görüntülenemedi');
      setViewerOpen(false);
    } finally {
      setViewerLoading(false);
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
    <Box sx={{ p: 2.5 }}>
      <Card sx={{ p: 2.5 }}>
        <Stack spacing={2.5}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h5">Dökümanlar</Typography>
            <Stack direction="row" spacing={1}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Icon icon="solar:document-text-bold" width={18} />}
                disabled={uploading}
                onClick={() => setTextDocOpen(true)}
              >
                Metin Ekle
              </Button>
              <Button
                variant="contained"
                size="small"
                startIcon={
                  uploading ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <Icon icon="solar:upload-bold" width={18} />
                  )
                }
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                PDF Yükle
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept=".pdf,.txt,.docx"
                onChange={handleUpload}
              />
            </Stack>
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.825rem' }}>
            PDF, TXT veya DOCX dosyaları yükleyin. AI asistanınız bu dökümanları kullanarak
            sorularınızı yanıtlayacak.
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : documents.length === 0 ? (
            <Box
              sx={{
                textAlign: 'center',
                py: 6,
                border: '1px dashed',
                borderColor: 'rgba(255, 255, 255, 0.06)',
                borderRadius: 3,
                bgcolor: 'rgba(255, 255, 255, 0.02)',
              }}
            >
              <Icon icon="solar:document-add-bold" width={44} style={{ opacity: 0.25, color: '#94a3b8' }} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Henüz döküman yüklenmedi
              </Typography>
            </Box>
          ) : (
            <List disablePadding>
              {documents.map((doc, index) => {
                const statusConf = STATUS_CONFIG[doc.status] || STATUS_CONFIG.pending;
                return (
                  <ListItem
                    key={doc.id}
                    sx={{
                      px: 1.5,
                      py: 1,
                      borderRadius: 1.5,
                      mb: 0.5,
                      transition: 'all 0.15s ease',
                      animation: `fadeIn 0.2s ease ${index * 0.03}s both`,
                      '@keyframes fadeIn': {
                        from: { opacity: 0 },
                        to: { opacity: 1 },
                      },
                      '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.03)' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Icon
                        icon={
                          doc.content_type === 'application/pdf'
                            ? 'solar:document-bold'
                            : 'solar:file-text-bold'
                        }
                        width={20}
                        color={doc.content_type === 'application/pdf' ? '#e2e8f0' : '#94a3b8'}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={doc.filename}
                      secondary={
                        doc.status === 'ready'
                          ? `${doc.chunk_count} parça indekslendi`
                          : doc.status === 'processing'
                            ? 'İşleniyor…'
                            : doc.error_message || undefined
                      }
                      primaryTypographyProps={{ fontSize: '0.875rem' }}
                      secondaryTypographyProps={{ fontSize: '0.75rem' }}
                    />
                    <ListItemSecondaryAction>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        {doc.status === 'processing' && <CircularProgress size={14} sx={{ color: '#94a3b8' }} />}
                        <Chip
                          label={statusConf.label}
                          color={statusConf.color}
                          size="small"
                          variant="outlined"
                          sx={{ height: 22, fontSize: '0.65rem' }}
                        />
                        {doc.status === 'ready' && (
                          <Tooltip title="Görüntüle">
                            <IconButton
                              size="small"
                              aria-label="Görüntüle"
                              onClick={() => handleViewDocument(doc.id)}
                            >
                              <Icon icon="solar:eye-bold" width={16} />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Agent Ata">
                          <IconButton
                            size="small"
                            aria-label="Agent ata"
                            onClick={() => handleOpenAssign(doc.id, doc.filename)}
                          >
                            <Icon icon="mdi:robot-outline" width={16} />
                          </IconButton>
                        </Tooltip>
                        <IconButton
                          edge="end"
                          size="small"
                          aria-label="Sil"
                          onClick={() => handleDelete(doc.id, doc.filename)}
                        >
                          <Icon icon="solar:trash-bin-minimalistic-bold" width={16} />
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

      {/* Text Document Dialog */}
      <Dialog
        open={textDocOpen}
        onClose={() => setTextDocOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Metin Dökümanı Ekle</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Başlık"
              fullWidth
              value={textDocTitle}
              onChange={(e) => setTextDocTitle(e.target.value)}
              placeholder="Döküman başlığı…"
            />
            <TextField
              multiline
              minRows={10}
              maxRows={20}
              fullWidth
              value={textDocContent}
              onChange={(e) => setTextDocContent(e.target.value)}
              placeholder="Döküman içeriğini buraya yazın..."
              sx={{
                '& .MuiOutlinedInput-root': {
                  fontSize: '0.875rem',
                  fontFamily: 'monospace',
                  lineHeight: 1.7,
                },
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setTextDocOpen(false)}>İptal</Button>
          <Button
            variant="contained"
            size="small"
            onClick={handleTextDocSave}
            disabled={uploading || !textDocTitle.trim() || !textDocContent.trim()}
          >
            {uploading ? <CircularProgress size={18} color="inherit" /> : 'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Document Viewer Dialog */}
      <Dialog
        open={viewerOpen}
        onClose={() => {
          if (viewerData?.blobUrl) URL.revokeObjectURL(viewerData.blobUrl);
          setViewerOpen(false);
          setViewerData(null);
        }}
        maxWidth="md"
        fullWidth
        slotProps={{ paper: { sx: { height: '80vh' } } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" noWrap sx={{ maxWidth: '80%' }}>
            {viewerData?.filename || 'Doküman'}
          </Typography>
          <IconButton
            size="small"
            onClick={() => {
              if (viewerData?.blobUrl) URL.revokeObjectURL(viewerData.blobUrl);
              setViewerOpen(false);
              setViewerData(null);
            }}
          >
            <Icon icon="solar:close-circle-bold" width={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          {viewerLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
              <CircularProgress size={32} />
            </Box>
          ) : viewerData?.type === 'text' ? (
            <Box
              sx={{
                flex: 1,
                overflow: 'auto',
                px: 3,
                py: 2,
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                lineHeight: 1.7,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                bgcolor: 'rgba(0, 0, 0, 0.15)',
              }}
            >
              {viewerData.content}
            </Box>
          ) : viewerData?.type === 'pdf' ? (
            <Box
              component="iframe"
              src={viewerData.blobUrl}
              sx={{
                flex: 1,
                width: '100%',
                border: 'none',
              }}
              title={viewerData.filename}
            />
          ) : null}
        </DialogContent>
      </Dialog>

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
              <CircularProgress size={24} />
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
                    sx={{
                      borderRadius: 1.5,
                      mb: 0.5,
                      bgcolor: isSelected ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                      '&:hover': {
                        bgcolor: isSelected
                          ? 'rgba(255, 255, 255, 0.06)'
                          : 'rgba(255, 255, 255, 0.03)',
                      },
                    }}
                  >
                    <Checkbox
                      checked={isSelected}
                      disableRipple
                      sx={{ mr: 1 }}
                    />
                    <ListItemText
                      primary={agent.name}
                      secondary={agent.description}
                      primaryTypographyProps={{ fontSize: '0.875rem' }}
                      secondaryTypographyProps={{
                        noWrap: true,
                        sx: { maxWidth: 280, fontSize: '0.75rem' },
                      }}
                    />
                    <Chip
                      label={agent.status === 'ready' ? 'Hazır' : agent.status === 'generating' ? 'Oluşturuluyor' : 'Hata'}
                      color={agent.status === 'ready' ? 'success' : agent.status === 'generating' ? 'warning' : 'error'}
                      size="small"
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.65rem' }}
                    />
                  </ListItemButton>
                );
              })}
            </List>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setAssignDialogOpen(false)} disabled={savingAssignment}>
            İptal
          </Button>
          <Button
            variant="contained"
            size="small"
            onClick={handleSaveAssignment}
            disabled={savingAssignment || allAgents.length === 0}
          >
            {savingAssignment ? <CircularProgress size={18} color="inherit" /> : 'Kaydet'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
