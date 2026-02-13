// ----------------------------------------------------------------------
// Request Types
// ----------------------------------------------------------------------

export interface MakeCallRequest {
  agent_id?: string;
  system_prompt?: string;
  max_participants?: number;
  empty_timeout?: number;
}

export interface RoomCreateRequest {
  name?: string;
  max_participants?: number;
  empty_timeout?: number;
}

// ----------------------------------------------------------------------
// Response Types
// ----------------------------------------------------------------------

export interface MakeCallResponse {
  token: string;
  room_name: string;
  ws_url: string;
  participant_identity: string;
  room_sid: string;
  ai_enabled: boolean;
  message: string;
}

export interface TokenResponse {
  token: string;
  room_name: string;
  ws_url: string;
  participant_identity: string;
}

export interface RoomResponse {
  room_name: string;
  sid: string;
  num_participants: number;
  max_participants: number;
  created_at: number;
}

export interface RoomListResponse {
  rooms: RoomResponse[];
}
