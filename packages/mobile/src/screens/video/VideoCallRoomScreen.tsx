import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useVideoCall } from '../../hooks/useVideoCall';

// ZegoCloud integration placeholder
// After installing @zegocloud/zego-uikit-prebuilt-call-rn, uncomment and use:
// import ZegoUIKitPrebuiltCall, { ONE_ON_ONE_VIDEO_CALL_CONFIG } from '@zegocloud/zego-uikit-prebuilt-call-rn';

export default function VideoCallRoomScreen({ route, navigation }: any) {
  const { callId } = route.params;
  const { call, loading, joinCall, leaveCall, updateMediaState } = useVideoCall(callId);
  const [isJoining, setIsJoining] = useState(false);
  const [callData, setCallData] = useState<any>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  useEffect(() => {
    handleJoinCall();
  }, []);

  const handleJoinCall = async () => {
    setIsJoining(true);
    const response = await joinCall();
    
    if (response) {
      setCallData(response);
      // ZegoCloud token and appId are in response.token and response.zegoAppId
    }
    
    setIsJoining(false);
  };

  const handleLeaveCall = async () => {
    Alert.alert(
      'Leave Call',
      'Are you sure you want to leave this call?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            await leaveCall();
            navigation.goBack();
          },
        },
      ]
    );
  };

  const toggleMute = async () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    await updateMediaState({ isMuted: newMutedState });
  };

  const toggleVideo = async () => {
    const newVideoState = !isVideoOff;
    setIsVideoOff(newVideoState);
    await updateMediaState({ isVideoOff: newVideoState });
  };

  if (isJoining || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Joining call...</Text>
      </View>
    );
  }

  // TODO: After installing ZegoCloud SDK, replace this with:
  /*
  return (
    <View style={styles.container}>
      <ZegoUIKitPrebuiltCall
        appID={callData.zegoAppId}
        appSign={callData.token}
        userID={callData.participant.userId}
        userName={callData.participant.displayName || 'User'}
        callID={call.zegoRoomId}
        config={{
          ...ONE_ON_ONE_VIDEO_CALL_CONFIG,
          onHangUp: () => {
            leaveCall();
            navigation.goBack();
          },
        }}
      />
    </View>
  );
  */

  return (
    <View style={styles.container}>
      <View style={styles.placeholder}>
        <Text style={styles.placeholderTitle}>📹 Video Call Active</Text>
        <Text style={styles.placeholderText}>
          {call?.title || 'Video Call'}
        </Text>
        <Text style={styles.placeholderSubtext}>
          To enable video calling, install ZegoCloud SDK:
        </Text>
        <Text style={styles.code}>
          npm install @zegocloud/zego-uikit-prebuilt-call-rn
        </Text>
        <Text style={styles.info}>
          Call ID: {callId}
        </Text>
        <Text style={styles.info}>
          Room: {call?.zegoRoomId}
        </Text>
        <Text style={styles.info}>
          Participants: {call?.participants.filter(p => p.status === 'JOINED').length}
        </Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, isMuted && styles.controlButtonActive]}
          onPress={toggleMute}
        >
          <Text style={styles.controlIcon}>{isMuted ? '🔇' : '🎤'}</Text>
          <Text style={styles.controlText}>
            {isMuted ? 'Unmute' : 'Mute'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, isVideoOff && styles.controlButtonActive]}
          onPress={toggleVideo}
        >
          <Text style={styles.controlIcon}>{isVideoOff ? '📷' : '📹'}</Text>
          <Text style={styles.controlText}>
            {isVideoOff ? 'Camera Off' : 'Camera On'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.leaveButton]}
          onPress={handleLeaveCall}
        >
          <Text style={styles.controlIcon}>📞</Text>
          <Text style={styles.controlText}>Leave</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1f2937',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1f2937',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#fff',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  placeholderTitle: {
    fontSize: 32,
    marginBottom: 16,
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  placeholderSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  code: {
    fontSize: 12,
    color: '#10b981',
    fontFamily: 'monospace',
    backgroundColor: '#374151',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  info: {
    fontSize: 14,
    color: '#d1d5db',
    marginBottom: 8,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 24,
    backgroundColor: '#111827',
  },
  controlButton: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#374151',
    minWidth: 80,
  },
  controlButtonActive: {
    backgroundColor: '#ef4444',
  },
  leaveButton: {
    backgroundColor: '#dc2626',
  },
  controlIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  controlText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
});
