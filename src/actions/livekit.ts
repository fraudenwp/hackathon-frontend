import axios from 'src/utils/axios';
import { endpoints } from 'src/utils/axios';

import type {
  MakeCallRequest,
  MakeCallResponse,
  RoomCreateRequest,
  RoomResponse,
  RoomListResponse,
  TokenResponse,
} from 'src/types/livekit';

// ----------------------------------------------------------------------

export async function makeCall(data?: MakeCallRequest): Promise<MakeCallResponse> {
  const res = await axios.post(endpoints.livekit.makeCall, data ?? {});
  return res.data;
}

export async function createRoom(data?: RoomCreateRequest): Promise<RoomResponse> {
  const res = await axios.post(endpoints.livekit.createRoom, data ?? {});
  return res.data;
}

export async function getRoomToken(roomName: string): Promise<TokenResponse> {
  const res = await axios.get(endpoints.livekit.roomToken(roomName));
  return res.data;
}

export async function listRooms(): Promise<RoomListResponse> {
  const res = await axios.get(endpoints.livekit.listRooms);
  return res.data;
}

export async function deleteRoom(roomName: string): Promise<void> {
  await axios.delete(endpoints.livekit.deleteRoom(roomName));
}

export async function startAi(roomName: string): Promise<void> {
  await axios.post(endpoints.livekit.startAi(roomName));
}

export async function stopAi(roomName: string): Promise<void> {
  await axios.post(endpoints.livekit.stopAi(roomName));
}
