import { useEffect, useRef, useCallback, useState } from 'react';

const WS_URL = 'ws://localhost:8000/ws/live-updates';
const HEARTBEAT_INTERVAL = 30000; // 30s

/**
 * useWebSocket — connects to the global live-updates WebSocket feed.
 * 
 * @param {Function} onMessage - callback invoked with each parsed message object
 * @returns {{ isConnected, lastEvent }}
 */
export function useWebSocket(onMessage) {
  const wsRef = useRef(null);
  const heartbeatRef = useRef(null);
  const retryRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    // Don't double-connect
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Start heartbeat — keeps the connection alive through proxies
        heartbeatRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, HEARTBEAT_INTERVAL);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastEvent(data);
          onMessageRef.current?.(data);
        } catch {
          // ignore non-JSON frames
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        clearInterval(heartbeatRef.current);
        // Auto-reconnect after 3 seconds
        retryRef.current = setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch (err) {
      // Retry on failure
      retryRef.current = setTimeout(connect, 3000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(retryRef.current);
      clearInterval(heartbeatRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { isConnected, lastEvent };
}
