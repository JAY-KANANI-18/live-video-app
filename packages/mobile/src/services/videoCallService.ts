import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface VideoCall {
  id: string;
  zegoRoomId: string;
  callType: 'ONE_ON_ONE' | 'GROUP' | 'BROADCAST' | 'CONFERENCE';
  status: 'SCHEDULED' | 'ACTIVE' | 'ENDED' | 'CANCELLED';
  hostId: string;
  title?: string;
  description?: string;
  startedAt?: string;
  endedAt?: string;
  duration?: number;
  maxParticipants: number;
  isRecording: boolean;
  host: {
    id: string;
    username: string;
    avatar?: string;
  };
  participants: VideoCallParticipant[];
}

export interface VideoCallParticipant {
  id: string;
  userId: string;
  role: 'HOST' | 'CO_HOST' | 'SPEAKER' | 'VIEWER';
  status: 'INVITED' | 'JOINED' | 'LEFT' | 'KICKED';
  displayName?: string;
  joinedAt?: string;
  isMuted: boolean;
  isVideoOff: boolean;
  user: {
    id: string;
    username: string;
    avatar?: string;
  };
}

export interface CreateCallRequest {
  callType: 'ONE_ON_ONE' | 'GROUP' | 'BROADCAST' | 'CONFERENCE';
  title?: string;
  description?: string;
  scheduledAt?: string;
  maxParticipants?: number;
  invitedUserIds?: string[];
}

export interface JoinCallResponse {
  videoCall: VideoCall;
  participant: VideoCallParticipant;
  token: string;
  zegoAppId: number;
}

class VideoCallService {
  private async getAuthToken(): Promise<string> {
    const token = await AsyncStorage.getItem('authToken');
    if (!token) throw new Error('Not authenticated');
    return token;
  }

  /**
   * Create a new video call
   */
  async createCall(data: CreateCallRequest): Promise<JoinCallResponse> {
    const token = await this.getAuthToken();
    const response = await axios.post(
      `${API_BASE_URL}/video/calls`,
      data,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.data;
  }

  /**
   * Join an existing video call
   */
  async joinCall(
    callId: string,
    displayName?: string,
    role?: 'SPEAKER' | 'VIEWER'
  ): Promise<JoinCallResponse> {
    const token = await this.getAuthToken();
    const response = await axios.post(
      `${API_BASE_URL}/video/calls/${callId}/join`,
      { displayName, role },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.data;
  }

  /**
   * Leave a video call
   */
  async leaveCall(callId: string): Promise<void> {
    const token = await this.getAuthToken();
    await axios.post(
      `${API_BASE_URL}/video/calls/${callId}/leave`,
      {},
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
  }

  /**
   * End a video call (host only)
   */
  async endCall(callId: string): Promise<VideoCall> {
    const token = await this.getAuthToken();
    const response = await axios.delete(
      `${API_BASE_URL}/video/calls/${callId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.data;
  }

  /**
   * Get video call details
   */
  async getCall(callId: string): Promise<VideoCall> {
    const token = await this.getAuthToken();
    const response = await axios.get(
      `${API_BASE_URL}/video/calls/${callId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.data;
  }

  /**
   * List active video calls
   */
  async listActiveCalls(
    myCallsOnly: boolean = false,
    callType?: string
  ): Promise<VideoCall[]> {
    const token = await this.getAuthToken();
    const params: any = { myCallsOnly };
    if (callType) params.callType = callType;

    const response = await axios.get(
      `${API_BASE_URL}/video/calls/active`,
      {
        headers: { Authorization: `Bearer ${token}` },
        params,
      }
    );
    return response.data.data;
  }

  /**
   * Update media state (mute/unmute, video on/off)
   */
  async updateMediaState(
    callId: string,
    updates: {
      isMuted?: boolean;
      isVideoOff?: boolean;
      isHandRaised?: boolean;
    }
  ): Promise<VideoCallParticipant> {
    const token = await this.getAuthToken();
    const response = await axios.patch(
      `${API_BASE_URL}/video/calls/${callId}/media`,
      updates,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.data;
  }

  /**
   * Kick a participant (host/co-host only)
   */
  async kickParticipant(callId: string, userId: string): Promise<void> {
    const token = await this.getAuthToken();
    await axios.post(
      `${API_BASE_URL}/video/calls/${callId}/kick`,
      { userId },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
  }

  /**
   * Send in-call message
   */
  async sendMessage(
    callId: string,
    content: string,
    type: string = 'text',
    metadata?: any
  ): Promise<any> {
    const token = await this.getAuthToken();
    const response = await axios.post(
      `${API_BASE_URL}/video/calls/${callId}/messages`,
      { content, type, metadata },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data.data;
  }

  /**
   * Get in-call messages
   */
  async getMessages(callId: string, limit: number = 50): Promise<any[]> {
    const token = await this.getAuthToken();
    const response = await axios.get(
      `${API_BASE_URL}/video/calls/${callId}/messages`,
      {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit },
      }
    );
    return response.data.data;
  }

  /**
   * Quick call to a user (creates and joins ONE_ON_ONE call)
   */
  async quickCall(userId: string): Promise<JoinCallResponse> {
    return this.createCall({
      callType: 'ONE_ON_ONE',
      invitedUserIds: [userId],
      maxParticipants: 2,
    });
  }
}

export const videoCallService = new VideoCallService();
