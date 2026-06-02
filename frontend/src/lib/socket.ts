'use client';

import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('pos_token') : null;
    socket = io(
      (process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001') + '/pos',
      {
        auth: { token: token || '' },
        autoConnect: false,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 10,
      },
    );
  }
  return socket;
}

export function resetSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
