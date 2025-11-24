import { useState, useEffect, useCallback } from 'react';
import { videoCallService, VideoCall, JoinCallResponse } from '../services/videoCallService';
import { Alert } from 'react-native';

export function useVideoCall(callId?: string) {
  const [call, setCall] = useState<VideoCall | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCall = useCallback(async () => {
    if (!callId) return;
    
    try {
      setLoading(true);
      const data = await videoCallService.getCall(callId);
      setCall(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load call');
    } finally {
      setLoading(false);
    }
  }, [callId]);

  useEffect(() => {
    if (callId) {
      loadCall();
    }
  }, [callId, loadCall]);

  const joinCall = async (displayName?: string, role?: 'SPEAKER' | 'VIEWER'): Promise<JoinCallResponse | null> => {
    if (!callId) {
      Alert.alert('Error', 'No call ID provided');
      return null;
    }

    try {
      setLoading(true);
      const response = await videoCallService.joinCall(callId, displayName, role);
      setCall(response.videoCall);
      setError(null);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to join call';
      setError(errorMsg);
      Alert.alert('Error', errorMsg);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const leaveCall = async () => {
    if (!callId) return;

    try {
      await videoCallService.leaveCall(callId);
    } catch (err: any) {
      console.error('Failed to leave call:', err);
    }
  };

  const endCall = async () => {
    if (!callId) return;

    try {
      setLoading(true);
      await videoCallService.endCall(callId);
      setCall(null);
      Alert.alert('Success', 'Call ended');
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to end call';
      Alert.alert('Error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const updateMediaState = async (updates: {
    isMuted?: boolean;
    isVideoOff?: boolean;
    isHandRaised?: boolean;
  }) => {
    if (!callId) return;

    try {
      await videoCallService.updateMediaState(callId, updates);
    } catch (err: any) {
      console.error('Failed to update media state:', err);
    }
  };

  return {
    call,
    loading,
    error,
    joinCall,
    leaveCall,
    endCall,
    updateMediaState,
    refresh: loadCall,
  };
}

export function useActiveCalls() {
  const [calls, setCalls] = useState<VideoCall[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCalls = useCallback(async (myCallsOnly: boolean = false) => {
    try {
      setLoading(true);
      const data = await videoCallService.listActiveCalls(myCallsOnly);
      setCalls(data);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load calls');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalls();
    
    // Refresh every 10 seconds
    const interval = setInterval(() => loadCalls(), 10000);
    return () => clearInterval(interval);
  }, [loadCalls]);

  const quickCall = async (userId: string): Promise<JoinCallResponse | null> => {
    try {
      setLoading(true);
      const response = await videoCallService.quickCall(userId);
      setError(null);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to start call';
      setError(errorMsg);
      Alert.alert('Error', errorMsg);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return {
    calls,
    loading,
    error,
    refresh: loadCalls,
    quickCall,
  };
}
