import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getToken } from './api';

const SOCKET_URL = import.meta.env.VITE_API_BASE || '';

let socket: Socket | null = null;

function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL || window.location.origin, {
      auth: { token: getToken() },
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}

export function useSocket() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = getSocket();
    if (!s.connected) s.connect();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);

    if (s.connected) setConnected(true);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
    };
  }, []);

  return { socket: getSocket(), connected };
}

export function useQrUpdates(courseId: string | null) {
  const [qrData, setQrData] = useState<{ token: string; expiresAt: string } | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!courseId) return;
    const s = getSocket();
    socketRef.current = s;

    if (!s.connected) s.connect();

    s.emit('join-course', courseId);

    const onQrUpdate = (data: { sessionId: string; courseId: string; token: string; expiresAt: string }) => {
      if (data.courseId === courseId) {
        setQrData({ token: data.token, expiresAt: data.expiresAt });
      }
    };

    s.on('qr-update', onQrUpdate);

    return () => {
      s.off('qr-update', onQrUpdate);
      s.emit('leave-course', courseId);
    };
  }, [courseId]);

  return qrData;
}
