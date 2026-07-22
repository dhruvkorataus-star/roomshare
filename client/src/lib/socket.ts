import { io, type Socket } from 'socket.io-client';
import { BASE_URL } from './api';

export function connectSocket(token: string): Socket {
  return io(BASE_URL, { auth: { token } });
}
