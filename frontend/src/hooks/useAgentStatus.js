import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:8001/ws/agent-status';

export const useAgentStatus = () => {
  const [agents, setAgents] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectDelay = 30000;

  const connect = useCallback(() => {
    try {
      const socket = new WebSocket(WS_URL);

      socket.onopen = () => {
        console.log('🔌 Agent Status WebSocket Connected');
        setIsConnected(true);
        setError(null);
        reconnectAttempts.current = 0;
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setAgents(data);
        } catch (e) {
          console.error('❌ Failed to parse agent status message', e);
        }
      };

      socket.onclose = (event) => {
        setIsConnected(false);
        if (!event.wasClean) {
          console.warn('⚠️ WebSocket closed unexpectedly. Reconnecting...');
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), maxReconnectDelay);
          reconnectAttempts.current += 1;
          setTimeout(connect, delay);
        }
      };

      socket.onerror = (err) => {
        console.error('❌ WebSocket Error:', err);
        setError('Connection error');
        socket.close();
      };

      socketRef.current = socket;
    } catch (err) {
      console.error('❌ Failed to establish WebSocket connection:', err);
      setError('Failed to connect');
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (socketRef.current) {
        socketRef.current.close(1000, 'Component unmounting');
      }
    };
  }, [connect]);

  return { agents, isConnected, error };
};
