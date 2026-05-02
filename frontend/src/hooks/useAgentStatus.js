import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = 'ws://localhost:8001/ws/agent-status';
const POLL_URL = 'http://localhost:8001/api/agent-status';

export const useAgentStatus = () => {
  const [agents, setAgents] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);
  const pollIntervalRef = useRef(null);

  const fetchFallback = useCallback(async () => {
    try {
      const res = await fetch(POLL_URL);
      if (res.ok) {
        const data = await res.json();
        setAgents(data);
      }
    } catch (err) {
      console.error('REST status fallback failed:', err);
    }
  }, []);

  const connect = useCallback(() => {
    try {
      const socket = new WebSocket(WS_URL);

      socket.onopen = () => {
        setIsConnected(true);
        setError(null);
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setAgents(data);
        } catch (e) {
          console.error('Failed to parse WS data:', e);
        }
      };

      socket.onclose = () => {
        setIsConnected(false);
        // Start polling fallback on disconnect
        if (!pollIntervalRef.current) {
          pollIntervalRef.current = setInterval(fetchFallback, 3000);
        }
      };

      socket.onerror = () => {
        setIsConnected(false);
        socket.close();
      };

      socketRef.current = socket;
    } catch (err) {
      console.error('WebSocket creation failed:', err);
      setIsConnected(false);
      if (!pollIntervalRef.current) {
        pollIntervalRef.current = setInterval(fetchFallback, 3000);
      }
    }
  }, [fetchFallback]);

  useEffect(() => {
    connect();
    // Fetch once right away in case of WS delay
    fetchFallback();

    return () => {
      if (socketRef.current) {
        socketRef.current.close(1000, 'Component unmounting');
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [connect, fetchFallback]);

  return { agents, isConnected, error };
};
