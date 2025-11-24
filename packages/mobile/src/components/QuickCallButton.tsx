import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useActiveCalls } from '../hooks/useVideoCall';

interface QuickCallButtonProps {
  userId: string;
  userName?: string;
  variant?: 'icon' | 'button';
}

/**
 * Quick call button component
 * Usage: <QuickCallButton userId="user-id-123" userName="John" />
 */
export default function QuickCallButton({ userId, userName, variant = 'icon' }: QuickCallButtonProps) {
  const navigation = useNavigation<any>();
  const { quickCall } = useActiveCalls();
  const [loading, setLoading] = useState(false);

  const handleQuickCall = async () => {
    if (!userId) {
      Alert.alert('Error', 'User ID is required to start a call');
      return;
    }

    Alert.alert(
      'Start Video Call',
      `Call ${userName || 'this user'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await quickCall(userId);
              
              if (response) {
                // Navigate to video call room
                navigation.navigate('VideoCallRoom', {
                  callId: response.videoCall.id,
                });
              }
            } catch (error) {
              console.error('Failed to start call:', error);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (variant === 'icon') {
    return (
      <TouchableOpacity
        style={styles.iconButton}
        onPress={handleQuickCall}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#3b82f6" />
        ) : (
          <Text style={styles.iconText}>📹</Text>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.button, loading && styles.buttonDisabled]}
      onPress={handleQuickCall}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <>
          <Text style={styles.buttonIcon}>📹</Text>
          <Text style={styles.buttonText}>Video Call</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 20,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonDisabled: {
    backgroundColor: '#93c5fd',
  },
  buttonIcon: {
    fontSize: 18,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
