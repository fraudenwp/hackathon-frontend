export interface TopAgent {
  id: string;
  name: string;
  conversation_count: number;
}

export interface DailyConversation {
  date: string;
  count: number;
}

export interface AnalyticsOverview {
  total_conversations: number;
  conversations_today: number;
  conversations_this_week: number;
  avg_duration_seconds: number;
  avg_message_count: number;
  total_documents: number;
  documents_ready: number;
  documents_processing: number;
  documents_failed: number;
  top_agents: TopAgent[];
  daily_conversations: DailyConversation[];
}
