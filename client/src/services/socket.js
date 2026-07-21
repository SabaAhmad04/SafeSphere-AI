import { io } from 'socket.io-client';

let socket = null;
let errorLogged = false;
let reconnectTimer = null;

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

export const connectSocket = () => {
  if (socket?.connected) return socket;
  if (socket) return socket;

  socket = io(SOCKET_URL, {
    transports: ['polling', 'websocket'],
    upgrade: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 3000,
    reconnectionDelayMax: 15000,
    timeout: 20000,
    autoConnect: true,
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket.id);
    errorLogged = false;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
    if (reason === 'io server disconnect') {
      reconnectTimer = setTimeout(() => {
        socket?.connect();
      }, 3000);
    }
  });

  socket.on('connect_error', (err) => {
    if (!errorLogged) {
      console.warn('[Socket] Connection error:', err.message);
      errorLogged = true;
    }
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    errorLogged = false;
  }
};
