import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

import { CONFIG } from '../global-config';

// ----------------------------------------------------------------------

const axiosInstance: AxiosInstance = axios.create({ baseURL: CONFIG.site.serverUrl, timeout: 60000 }); // 1 dakika


// Token'ı dinamik olarak set etmek için fonksiyon
export const setAuthToken = (token: string | null) => {
  if (token) {
    axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axiosInstance.defaults.headers.common['Authorization'];
  }
};

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // CORS / network hatalarında response yoktur:
    if (!error.response) {
      // konsola ham objeyi atın:
      // error.message, error.code ('ERR_NETWORK'), error.config, error.request vs.
      console.error('AXIOS NETWORK/ CORS ERROR:', error.toJSON ? error.toJSON() : error);
      return Promise.reject(error); // düz string yerine ham error'u fırlat
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;

// ----------------------------------------------------------------------

export const fetcher = async (args: string | [string, AxiosRequestConfig]) => {
  const [url, config] = Array.isArray(args) ? args : [args];
  const res = await axiosInstance.get(url, { ...config });
  return res.data;
};

// ----------------------------------------------------------------------

export const endpoints = {
  auth: {
    signup: '/auth/signup/',
    login: '/auth/login',
    },
  user: {
    root: '/user/',
    getUser: '/user/user/',
    me: '/user/me/',
    create: '/user/create/',
  },
  livekit: {
    makeCall: '/livekit/make-call',
    createRoom: '/livekit/rooms/create',
    listRooms: '/livekit/rooms',
    roomToken: (roomName: string) => `/livekit/rooms/${roomName}/token`,
    deleteRoom: (roomName: string) => `/livekit/rooms/${roomName}`,
    startAi: (roomName: string) => `/livekit/rooms/${roomName}/start-ai`,
    stopAi: (roomName: string) => `/livekit/rooms/${roomName}/stop-ai`,
  },
  document: {
    upload: '/document/upload',
    list: '/document/',
    delete: (docId: string) => `/document/${docId}`,
    view: (docId: string) => `/document/${docId}/view`,
  },
  agent: {
    create: '/agent/',
    list: '/agent/',
    detail: (id: string) => `/agent/${id}`,
    update: (id: string) => `/agent/${id}`,
    delete: (id: string) => `/agent/${id}`,
    assignDocs: (id: string) => `/agent/${id}/documents`,
    listDocs: (id: string) => `/agent/${id}/documents`,
    byDocument: (docId: string) => `/agent/by-document/${docId}`,
    conversations: (id: string) => `/agent/${id}/conversations`,
    conversationSummary: (agentId: string, convId: string) => `/agent/${agentId}/conversations/${convId}/summary`,
  },
  analytics: {
    overview: '/analytics/overview',
  },
  conversation: {
    list: '/conversation/',
  },
};
