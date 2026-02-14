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
  teaching_mode: 'default' | 'socratic';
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
  teaching_mode?: string;
}

export interface AgentDocumentAssignRequest {
  document_ids: string[];
}

// ----------------------------------------------------------------------
// Conversation Types
// ----------------------------------------------------------------------

export interface ConversationMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: string;
}

export interface AgentConversation {
  id: string;
  agent_id?: string | null;
  agent_name?: string | null;
  room_name: string;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  total_duration_seconds?: number;
  summary?: string | null;
  message_count: number;
  messages: ConversationMessage[];
}

export interface ConversationPaginatedResponse {
  conversations: AgentConversation[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
