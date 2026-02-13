import { z } from 'zod';

// ----------------------------------------------------------------------
// Agent Types
// ----------------------------------------------------------------------

export interface AgentItem {
  id: string;
  name: string;
  description: string;
  system_prompt: string;
  status: 'generating' | 'ready' | 'failed';
  created_at: string;
  document_count: number;
}

export interface AgentListResponse {
  agents: AgentItem[];
}

export interface AgentDocumentItem {
  id: string;
  filename: string;
  status: string;
  content_type: string;
  created_at: string;
}

// ----------------------------------------------------------------------
// Request Types
// ----------------------------------------------------------------------

export const agentCreateSchema = z.object({
  name: z.string().min(1, 'Agent adı gereklidir').max(100),
  description: z.string().min(1, 'Açıklama gereklidir').max(1000),
});

export type AgentCreateData = z.infer<typeof agentCreateSchema>;

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  system_prompt?: string;
}

export interface AgentDocumentAssignRequest {
  document_ids: string[];
}
