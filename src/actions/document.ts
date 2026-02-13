import axios, { endpoints } from 'src/utils/axios';
import type { DocumentItem, DocumentListResponse } from 'src/types/document';

export async function uploadDocument(file: File): Promise<DocumentItem> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await axios.post(endpoints.document.upload, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function listDocuments(): Promise<DocumentListResponse> {
  const res = await axios.get(endpoints.document.list);
  return res.data;
}

export async function deleteDocument(docId: string): Promise<void> {
  await axios.delete(endpoints.document.delete(docId));
}

export interface DocumentViewResponse {
  type: 'text' | 'pdf';
  content?: string;
  blobUrl?: string;
  filename: string;
}

export async function viewDocument(docId: string): Promise<DocumentViewResponse> {
  const res = await axios.get(endpoints.document.view(docId), {
    responseType: 'blob',
  });

  const contentType = res.headers['content-type'] || '';

  // Text dosyaları JSON olarak döner
  if (contentType.includes('application/json')) {
    const text = await (res.data as Blob).text();
    const json = JSON.parse(text);
    return { type: 'text', content: json.content, filename: json.filename };
  }

  // PDF ve diğer dosyalar blob olarak döner
  const blobUrl = URL.createObjectURL(res.data as Blob);
  const disposition = res.headers['content-disposition'] || '';
  const filenameMatch = disposition.match(/filename="?([^"]+)"?/);
  const filename = filenameMatch?.[1] || 'document.pdf';

  return { type: 'pdf', blobUrl, filename };
}
