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
