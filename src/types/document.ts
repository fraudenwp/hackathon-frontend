export interface DocumentItem {
  id: string;
  filename: string;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  chunk_count: number;
  content_type: string;
  created_at: string;
  error_message?: string | null;
}

export interface DocumentListResponse {
  documents: DocumentItem[];
}
