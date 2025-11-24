import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { videoCallService } from '../../services/videoCallService';

export default function StartCallScreen({ route, navigation }: any) {
  const { type = 'ONE_ON_ONE' } = route.params || {};
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('10');
  const [loading, setLoading] = useState(false);

  const handleStartCall = async () => {
    if (type === 'ONE_ON_ONE' && !title) {
      Alert.alert('Error', 'Please enter the user ID to call');
      return;
    }

    setLoading(true);

    try {
      const response = await videoCallService.createCall({
        callType: type,
        title: title || undefined,
        description: description || undefined,
        maxParticipants: parseInt(maxParticipants) || 10,
      });

      // Navigate to the video call room
      navigation.replace('VideoCallRoom', { callId: response.videoCall.id });
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to start call');
    } finally {
      setLoading(false);
    }
  };

  const getMaxParticipantsForType = () => {
    switch (type) {
      case 'ONE_ON_ONE':
        return 2;
      case 'GROUP':
        return 50;
      case 'BROADCAST':
        return 1000;
      case 'CONFERENCE':
        return 100;
      default:
        return 10;
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.headerTitle}>Start {type.replace('_', ' ')} Call</Text>
        <Text style={styles.headerSubtitle}>
          Configure your video call settings
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>
            {type === 'ONE_ON_ONE' ? 'User ID to Call *' : 'Call Title'}
          </Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder={type === 'ONE_ON_ONE' ? 'Enter user ID' : 'Enter call title'}
            placeholderTextColor="#9ca3af"
          />

          {type !== 'ONE_ON_ONE' && (
            <>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Describe the purpose of this call"
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
              />

              <Text style={styles.label}>
                Max Participants (1-{getMaxParticipantsForType()})
              </Text>
              <TextInput
                style={styles.input}
                value={maxParticipants}
                onChangeText={setMaxParticipants}
                placeholder="10"
                placeholderTextColor="#9ca3af"
                keyboardType="number-pad"
              />
            </>
          )}

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>ℹ️ Call Type: {type}</Text>
            <Text style={styles.infoText}>
              {type === 'ONE_ON_ONE' && 'Direct 1-on-1 video call with another user'}
              {type === 'GROUP' && 'Small group call with up to 50 participants'}
              {type === 'BROADCAST' && 'Large broadcast with up to 1000 viewers'}
              {type === 'CONFERENCE' && 'Professional conference with up to 100 speakers'}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.startButton, loading && styles.startButtonDisabled]}
            onPress={handleStartCall}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.startButtonText}>Start Call</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 24,
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: '#1e3a8a',
  },
  startButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  startButtonDisabled: {
    backgroundColor: '#93c5fd',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
});
