import axios, { endpoints } from 'src/utils/axios';
import type {
  AgentItem,
  AgentListResponse,
  AgentCreateData,
  AgentUpdateRequest,
  AgentDocumentAssignRequest,
  AgentDocumentItem,
  ConversationPaginatedResponse,
} from 'src/types/agent';

export async function createAgent(data: AgentCreateData): Promise<AgentItem> {
  const res = await axios.post(endpoints.agent.create, data);
  return res.data;
}

export async function listAgents(): Promise<AgentListResponse> {
  const res = await axios.get(endpoints.agent.list);
  return res.data;
}

export async function getAgent(agentId: string): Promise<AgentItem> {
  const res = await axios.get(endpoints.agent.detail(agentId));
  return res.data;
}

export async function updateAgent(agentId: string, data: AgentUpdateRequest): Promise<AgentItem> {
  const res = await axios.patch(endpoints.agent.update(agentId), data);
  return res.data;
}

export async function deleteAgent(agentId: string): Promise<void> {
  await axios.delete(endpoints.agent.delete(agentId));
}

export async function assignDocuments(
  agentId: string,
  data: AgentDocumentAssignRequest
): Promise<void> {
  await axios.post(endpoints.agent.assignDocs(agentId), data);
}

export async function getAgentDocuments(agentId: string): Promise<AgentDocumentItem[]> {
  const res = await axios.get(endpoints.agent.listDocs(agentId));
  return res.data;
}

export async function getDocumentAgents(documentId: string): Promise<AgentItem[]> {
  const res = await axios.get(endpoints.agent.byDocument(documentId));
  return res.data;
}

export async function assignDocumentToAgents(
  documentId: string,
  agentIds: string[]
): Promise<void> {
  await axios.post(endpoints.agent.byDocument(documentId), { agent_ids: agentIds });
}

export async function getAgentConversations(
  agentId: string,
  page: number = 1,
  pageSize: number = 10
): Promise<ConversationPaginatedResponse> {
  const res = await axios.get(endpoints.agent.conversations(agentId), {
    params: { page, page_size: pageSize },
  });
  return res.data;
}

export async function generateConversationSummary(
  agentId: string,
  conversationId: string
): Promise<{ summary: string }> {
  const res = await axios.post(endpoints.agent.conversationSummary(agentId, conversationId));
  return res.data;
}

export async function getAllConversations(
  page: number = 1,
  pageSize: number = 20
): Promise<ConversationPaginatedResponse> {
  const res = await axios.get(endpoints.conversation.list, {
    params: { page, page_size: pageSize },
  });
  return res.data;
}
