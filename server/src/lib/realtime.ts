import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { verifyToken } from './jwt.js';

let io: Server | null = null;

export function initRealtime(httpServer: HttpServer, allowedOrigins: string[]) {
  io = new Server(httpServer, { cors: { origin: allowedOrigins } });

  // Sockets are authenticated the same way as the REST routes: the client sends
  // its JWT when connecting, and we reject the connection if it isn't valid.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (typeof token !== 'string') {
      next(new Error('Authentication required'));
      return;
    }

    try {
      socket.data.userId = verifyToken(token).userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    // Each user gets their own room, so a message can be delivered to every
    // device that person has open without broadcasting it to anyone else.
    socket.join(`user:${socket.data.userId}`);
  });

  return io;
}

export function notifyNewMessage(recipientId: string, conversationId: string, message: unknown) {
  // Optional call: if the realtime layer is unavailable the message has still
  // been saved, so sending simply falls back to being visible on refresh.
  io?.to(`user:${recipientId}`).emit('message:new', { conversationId, message });
}
